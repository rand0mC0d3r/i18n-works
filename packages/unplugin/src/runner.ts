import { readFile } from "node:fs/promises";
import path from "node:path";

import type { SourceAdapter } from "@i18n-works/compiler";
import { configFilePath, hashContent } from "@i18n-works/core";

import type { LoadEnv, OptionsLoader } from "./options-file.js";
import { loadNativeConfig } from "./options-file.js";
import { watchedFiles } from "./plugin.js";
import type { PluginSession } from "./session.js";
import { activate, applyConfig, CONSOLE_REPORT, createSession, needsReloadOnSwitch } from "./session.js";
import type { Reporter } from "./sync-report.js";
import type { TransformOutput } from "./transform.js";
import { transformFile } from "./transform.js";
import { createRuntimeModule } from "./virtual/runtime.js";

const BUILD_ENV: LoadEnv = { command: "build", mode: "production" };

interface RootState {
  appliedCatalogs: string | undefined;
  appliedConfig: string | undefined;
  inFlight: Promise<PluginSession> | undefined;
  initialized: boolean;
  session: PluginSession;
  sourcemap: boolean;
}

export interface EnsureSyncedOptions {
  report?: Reporter;
  sourcemap?: boolean;
}

export interface RuntimeCodeOptions {
  /**
   * Directory to resolve catalogue dynamic import paths relative to. Uses POSIX separators with a leading `./` or
   * `../`.
   */
  relativeTo?: string;
}

export interface BundlerRunner {
  ensureSynced(root: string, options?: EnsureSyncedOptions): Promise<PluginSession>;
  loadRuntimeCode(session: PluginSession, options?: RuntimeCodeOptions): string;
  reset(): void;
  transform(
    session: PluginSession,
    code: string,
    id: string,
    warn: (message: string) => void,
  ): Promise<null | TransformOutput>;
  watchedFiles(session: PluginSession): string[];
}

async function fileFingerprint(filePath: string): Promise<string | undefined> {
  try {
    return hashContent(await readFile(filePath, "utf8"));
  } catch {
    return undefined;
  }
}

async function catalogsFingerprint(catalogFiles: Record<string, string>): Promise<string> {
  const entries = Object.entries(catalogFiles).toSorted(([a], [b]) => a.localeCompare(b));
  const hashes = await Promise.all(
    entries.map(async ([locale, file]) => `${locale}:${(await fileFingerprint(file)) ?? "missing"}`),
  );
  return hashContent(hashes.join("\n"));
}

function toRelativeSpecifier(fromDir: string, targetFile: string): string {
  const relative = path.relative(fromDir, targetFile).replaceAll("\\", "/");
  return relative.startsWith("./") || relative.startsWith("../") ? relative : `./${relative}`;
}

function resolveCatalogPaths(
  catalogFiles: Record<string, string>,
  relativeTo: string | undefined,
): Record<string, string> {
  if (relativeTo === undefined) return catalogFiles;
  return Object.fromEntries(
    Object.entries(catalogFiles).map(([locale, file]) => [locale, toRelativeSpecifier(relativeTo, file)]),
  );
}

function getOrCreateRootState(
  roots: Map<string, RootState>,
  resolvedRoot: string,
  adapters: readonly SourceAdapter[],
): RootState {
  const existing = roots.get(resolvedRoot);
  if (existing !== undefined) return existing;
  const created: RootState = {
    appliedCatalogs: undefined,
    appliedConfig: undefined,
    inFlight: undefined,
    initialized: false,
    session: createSession(adapters),
    sourcemap: false,
  };
  roots.set(resolvedRoot, created);
  return created;
}

async function syncRoot(
  resolvedRoot: string,
  state: RootState,
  loadOptions: OptionsLoader,
  report: Reporter,
  sourcemap: boolean,
): Promise<PluginSession> {
  const configHash = await fileFingerprint(configFilePath(resolvedRoot));
  const configChanged = !state.initialized || state.appliedConfig !== configHash;

  if (configChanged) {
    await applyConfig(state.session, loadOptions, resolvedRoot, BUILD_ENV);
    activate(state.session, { command: "build", root: resolvedRoot }, report, sourcemap);
    await state.session.syncer.sync(report);
    state.appliedConfig = configHash;
    state.appliedCatalogs = await catalogsFingerprint(state.session.syncer.state.catalogFiles);
    state.initialized = true;
    state.sourcemap = sourcemap;
    return state.session;
  }

  const currentCatalogs = await catalogsFingerprint(state.session.syncer.state.catalogFiles);
  if (currentCatalogs !== state.appliedCatalogs || state.sourcemap !== sourcemap) {
    activate(state.session, { command: "build", root: resolvedRoot }, report, sourcemap);
    await state.session.syncer.sync(report);
    state.appliedCatalogs = await catalogsFingerprint(state.session.syncer.state.catalogFiles);
    state.sourcemap = sourcemap;
  }
  return state.session;
}

/**
 * Shared build runner for bundlers that do not use unplugin's hook pipeline directly (such as Parcel 2 and Turbopack).
 * Manages per-root sessions, deduplicates concurrent syncs, and reloads when `i18n-works.config.js` or any catalogue
 * file changes on disk.
 */
export function createBundlerRunner(
  loadOptions: OptionsLoader = loadNativeConfig,
  adapters: readonly SourceAdapter[] = [],
): BundlerRunner {
  const roots = new Map<string, RootState>();

  return {
    async ensureSynced(root: string, options: EnsureSyncedOptions = {}): Promise<PluginSession> {
      const resolvedRoot = path.resolve(root);
      const state = getOrCreateRootState(roots, resolvedRoot, adapters);
      if (state.inFlight !== undefined) return state.inFlight;
      const run = syncRoot(
        resolvedRoot,
        state,
        loadOptions,
        options.report ?? CONSOLE_REPORT,
        options.sourcemap ?? false,
      );
      state.inFlight = run;
      try {
        return await run;
      } finally {
        state.inFlight = undefined;
      }
    },
    loadRuntimeCode(session: PluginSession, options: RuntimeCodeOptions = {}): string {
      session.servedReloadOnSwitch = needsReloadOnSwitch(session.syncer);
      const catalogs = resolveCatalogPaths(session.syncer.state.catalogFiles, options.relativeTo);
      return createRuntimeModule(
        catalogs,
        session.syncer.sourceLocale,
        session.servedReloadOnSwitch,
        session.syncer.isServing(),
      );
    },
    reset(): void {
      roots.clear();
    },
    transform(
      session: PluginSession,
      code: string,
      id: string,
      warn: (message: string) => void,
    ): Promise<null | TransformOutput> {
      return transformFile(session, code, id, warn);
    },
    watchedFiles,
  };
}
