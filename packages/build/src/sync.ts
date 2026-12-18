import { glob, readFile, rm } from "node:fs/promises";
import path from "node:path";

import { extractMessages, RUNTIME_MODULE } from "@i18n-works/compiler";
import type { SourceAdapter } from "@i18n-works/compiler";
import {
  buildCatalogs,
  debugLog,
  DEFAULT_ORPHAN_RETENTION_MINUTES,
  hashContent,
  IndexState,
  localeFilePath,
  mapWithConcurrency,
  pluginMessage,
  sameCatalog,
} from "@i18n-works/core";
import type {
  Catalog,
  ExtractedMessage,
  ExtractionBatch,
  ExtractionCacheEntry,
  I18nWorksOptions,
  LocaleFile,
} from "@i18n-works/core";
import { resolveProvider } from "@i18n-works/providers";

import { resolveAdaptersForFile } from "./adapters.js";
import { reportLocales } from "./sync-report.js";
import type { BuildResult, Reporter } from "./sync-report.js";

/** Default source globs scanned for translatable text. */
const DEFAULT_INCLUDE = ["src/**/*.{tsx,jsx,ts,js,svelte,vue,astro,mdx}"];
/** Default globs skipped during scanning: tests and dependencies. */
const DEFAULT_EXCLUDE = ["**/*.test.*", "**/node_modules/**"];
/** Source files read at once while indexing, so large projects do not open every file together. */
const READ_CONCURRENCY = 16;

/** What a sync reads from the build: `serve` under a dev server, and the project root. */
export interface SyncConfig {
  command: "build" | "serve";
  root: string;
}

// Pre-merge builds wrote `<locale>.sources.json` next to `<locale>.json`. Nothing reads those files any more.
async function removeLegacySidecars(outDir: string, locales: string[]): Promise<void> {
  await Promise.all(locales.map((locale) => rm(path.join(outDir, `${locale}.sources.json`), { force: true })));
}

/**
 * Owns the source index for one plugin instance: which files are extracted, which messages are translated, and what is
 * written to disk. Syncs run one at a time through `runSync`.
 */
export class Syncer {
  public readonly delivery: "build" | "runtime";
  public readonly locales: string[];
  public readonly sourceLocale: string;
  public readonly state = new IndexState();
  private activeReport: Reporter | undefined;
  private config!: SyncConfig;
  private readonly costs: boolean;
  private readonly debug: boolean;
  private readonly directory: string;
  private readonly exclude: string[];
  private readonly include: string[];
  private readonly optionalAdapters = new Map<string, Promise<SourceAdapter>>();
  private readonly orphanRetentionMinutes: number;
  /** Resolved once, so an invalid provider fails at startup. Fallback warnings go to the sync that is running. */
  private readonly provider: ReturnType<typeof resolveProvider>;
  private queue: Promise<void> = Promise.resolve();
  private readonly validation: boolean;

  public constructor(
    private readonly options: I18nWorksOptions,
    private readonly adapters: readonly SourceAdapter[] = [],
  ) {
    this.sourceLocale = options.sourceLocale ?? "en";
    this.locales = options.locales;
    this.directory = options.directory ?? ".i18n-works";
    this.delivery = options.delivery ?? "build";
    this.debug = options.debug ?? false;
    this.costs = options.costs ?? false;
    this.orphanRetentionMinutes = options.orphanRetentionMinutes ?? DEFAULT_ORPHAN_RETENTION_MINUTES;
    this.include = options.include ?? DEFAULT_INCLUDE;
    this.exclude = options.exclude ?? DEFAULT_EXCLUDE;
    this.provider = resolveProvider(options.provider, (message) => this.activeReport?.warn(message));
    this.validation = options.validation ?? false;
  }

  /** Resolves explicit and optional framework adapters needed to parse or transform `file`. */
  public adaptersFor(file: string): Promise<readonly SourceAdapter[]> {
    return resolveAdaptersForFile(file, this.config.root, this.adapters, this.optionalAdapters);
  }

  /** Called once the bundler resolves its config, before any sync runs. */
  public attach(config: SyncConfig): void {
    this.config = config;
  }

  public explicitLocale(): string | undefined {
    return this.options.locale ?? process.env["I18N_WORKS_LOCALE"];
  }

  /** True under the Vite dev server, which renders the source locale and keeps every catalogue. */
  public isServing(): boolean {
    return this.config.command === "serve";
  }

  /** Whether a newly created file matches the configured `include` and `exclude` globs, relative to the Vite root. */
  public isSourceCandidate(file: string): boolean {
    const relative = path.relative(this.config.root, file).split(path.sep).join("/");
    return (
      this.include.some((p) => path.matchesGlob(relative, p)) &&
      !this.exclude.some((p) => path.matchesGlob(relative, p))
    );
  }

  public localesDir(): string {
    return path.resolve(this.config.root, this.directory, "locales");
  }

  // Runs syncs one after another so overlapping saves cannot interleave writes or API calls.
  public runSync(report: Reporter, changedFile?: string): Promise<string[]> {
    const next = this.queue.then(() => this.sync(report, changedFile));
    this.queue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  public selectedLocale(): string {
    return this.explicitLocale() ?? this.sourceLocale;
  }

  // Re-indexes sources, translates missing or stale messages, and writes catalogues. Incremental hot updates re-read
  // Only `changedFile`; in-memory state commits before any translation error is rethrown.
  public async sync(report: Reporter, changedFile?: string): Promise<string[]> {
    this.activeReport = report;
    const incremental = changedFile !== undefined && this.state.extractions.has(changedFile);
    const files = incremental ? [...this.state.extractions.keys()] : await this.collectFiles();
    const { indexed, nextExtractions } = await this.extractFiles(files, incremental, changedFile);
    const { previous, result } = await this.translate(report, indexed);

    await this.saveRegistry(report, result);
    await this.saveLocales(result);
    const changed = this.commit(indexed, nextExtractions, previous, result);

    reportLocales(report, result, Boolean(this.provider), this.options.failOnMissingProvider);

    if (result.messages.length > 0)
      report.info(pluginMessage(`indexed ${result.messages.length} messages across ${files.length} files.`));

    // The successful locales are already written, so only the first failure is thrown; the rest are reported.
    const failures = [...result.failures];
    for (const [locale, error] of failures.slice(1))
      report.warn(pluginMessage(`${locale} translation failed: ${(error as Error).message}`));
    if (failures.length > 0) throw failures[0][1];
    return changed;
  }

  // Node's glob resolves paths relative to `cwd`; excludes are matched here for Node 22 compatibility.
  private async collectFiles(): Promise<string[]> {
    const found: string[] = [];
    for await (const file of glob(this.include, { cwd: this.config.root })) {
      const relative = file.split(path.sep).join("/");
      if (this.exclude.some((p) => path.matchesGlob(relative, p))) continue;
      found.push(path.resolve(this.config.root, file));
    }
    return found;
  }

  // Swaps the new index, extractions and catalogues into memory, and returns the locales whose catalogue changed.
  private commit(
    indexed: { file: string; messages: ExtractedMessage[] }[],
    nextExtractions: Map<string, ExtractionCacheEntry>,
    previous: Map<string, LocaleFile>,
    result: BuildResult,
  ): string[] {
    const { state } = this;
    const outDir = this.localesDir();
    const nextCatalogs = new Map<string, Catalog>([[this.sourceLocale, result.sourceFile.messages]]);
    for (const [locale, translation] of result.locales) nextCatalogs.set(locale, translation.file.messages);
    // A failed locale keeps its previous file on disk, so the build keeps serving the previous text for it.
    for (const locale of result.failures.keys()) nextCatalogs.set(locale, previous.get(locale)?.messages ?? {});
    const changed = [...nextCatalogs]
      .filter(([locale, messages]) => !sameCatalog(state.catalogs.get(locale), messages))
      .map(([locale]) => locale);

    let offset = 0;
    state.fileMessages = new Map();
    for (const { file, messages } of indexed) {
      state.fileMessages.set(file, result.messages.slice(offset, offset + messages.length));
      offset += messages.length;
    }
    state.extractions = nextExtractions;
    state.catalogs = nextCatalogs;
    state.catalogFiles = Object.fromEntries(this.locales.map((locale) => [locale, localeFilePath(outDir, locale)]));
    return changed;
  }

  // Returns the cached extraction when it is still valid, otherwise reads and extracts the file.
  private async extractFile(
    file: string,
    incremental: boolean,
    changedFile: string | undefined,
  ): Promise<ExtractionCacheEntry> {
    const cached = this.state.extractions.get(file);
    if (cached && incremental && file !== changedFile) return cached;
    const code = await readFile(file, "utf8");
    const hash = hashContent(code);
    if (cached?.hash === hash) return cached;
    if (!code.includes(RUNTIME_MODULE)) return { hash, messages: [] };
    const adapters = await this.adaptersFor(file);
    return { hash, messages: extractMessages(code, file, undefined, adapters) };
  }

  private async extractFiles(files: string[], incremental: boolean, changedFile?: string): Promise<ExtractionBatch> {
    const outcomes = await mapWithConcurrency(files, READ_CONCURRENCY, (file) =>
      this.extractFile(file, incremental, changedFile),
    );
    const nextExtractions = new Map<string, ExtractionCacheEntry>();
    const indexed: { file: string; messages: ExtractedMessage[] }[] = [];
    files.forEach((file, index) => {
      const outcome = outcomes[index];
      if (outcome.status === "rejected") throw outcome.reason;
      nextExtractions.set(file, outcome.value);
      indexed.push({ file, messages: outcome.value.messages });
    });
    return { indexed, nextExtractions };
  }

  // With build delivery and an explicit locale (for example one CI matrix job), only that catalogue is needed.
  private localesToTranslate(): string[] {
    const others = this.locales.filter((x) => x !== this.sourceLocale);
    const explicit = this.explicitLocale();
    if (this.delivery === "build" && explicit !== undefined && explicit !== "" && !this.isServing())
      return others.filter((x) => x === explicit);
    return others;
  }

  private registryFile(): string {
    return path.resolve(this.config.root, this.directory, "registry.json");
  }

  private async saveLocales(result: BuildResult): Promise<void> {
    const { sourceLocale, state } = this;
    const outDir = this.localesDir();
    // Registry is written first so IDs referenced by catalogues are already stored.
    await Promise.all([
      state.writeLocale(localeFilePath(outDir, sourceLocale), result.sourceFile),
      ...[...result.locales].map(([locale, translation]) =>
        state.writeLocale(localeFilePath(outDir, locale), translation.file),
      ),
    ]);
    if (!state.legacySidecarsRemoved) {
      await removeLegacySidecars(outDir, [sourceLocale, ...this.locales]);
      state.legacySidecarsRemoved = true;
    }
  }

  private async saveRegistry(report: Reporter, result: BuildResult): Promise<void> {
    if (this.debug)
      for (const entry of result.pruned)
        debugLog(`removed ${entry.id} ${JSON.stringify(entry.source)} (last seen ${entry.lastSeen})`);
    if (result.pruned.length > 0)
      report.info(pluginMessage(`removed ${result.pruned.length} registry entries no longer in the source.`));
    await this.state.writeRegistry(this.registryFile(), result.registry);
    if (result.ambiguous.length > 0) {
      const message = pluginMessage(
        `${result.ambiguous.length} duplicated texts changed occurrence count, so their IDs may have moved (e.g. "${result.ambiguous[0]}").`,
      );
      if (this.options.onAmbiguous === "error") report.error(message);
      else report.warn(message);
    }
  }

  // Reads the stored registry and locale files, then translates the messages that are missing or stale.
  private async translate(
    report: Reporter,
    indexed: { file: string; messages: ExtractedMessage[] }[],
  ): Promise<{ previous: Map<string, LocaleFile>; result: BuildResult }> {
    const { sourceLocale, state } = this;
    const outDir = this.localesDir();
    const locales = this.localesToTranslate();
    const localeIds = [sourceLocale, ...locales];
    const [registry, ...localeFiles] = await Promise.all([
      state.readRegistry(this.registryFile(), report.warn),
      ...localeIds.map((locale) => state.readLocale(localeFilePath(outDir, locale), report.warn)),
    ]);
    const previous = new Map<string, LocaleFile>(localeIds.map((locale, index) => [locale, localeFiles[index]]));

    const result = await buildCatalogs({
      costs: this.costs,
      debug: this.debug,
      files: indexed,
      ...(this.options.guidance === undefined ? {} : { guidance: this.options.guidance }),
      ...(this.options.instructions === undefined ? {} : { instructions: this.options.instructions }),
      localeConcurrency: Math.max(1, Math.floor(this.options.localeConcurrency ?? 2)),
      locales,
      orphanRetentionMinutes: this.orphanRetentionMinutes,
      previous,
      provider: this.provider,
      registry,
      sourceLocale,
      validation: this.validation,
    });
    return { previous, result };
  }
}
