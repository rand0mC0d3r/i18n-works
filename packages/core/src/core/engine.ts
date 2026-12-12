import { pruneOrphans, reconcile, recordCost } from "../identity/registry.js";
import { emptyLocaleFile } from "../io/store.js";
import type { LocaleFile } from "../io/store.js";
import type {
  Catalog,
  ExtractedMessage,
  Registry,
  RegistryEntry,
  ResolvedMessage,
  TranslationProvider,
  TranslationRequest,
} from "../types.js";
import { mapWithConcurrency } from "./concurrency.js";
import { translateLocale } from "./translate.js";
import type { LocaleTranslation } from "./translate.js";

/** Inputs for {@link buildCatalogs}. */
export interface CatalogBuildInput {
  /** Logs each AI request that produced translations, and records it in `registry.costs` with its estimated cost. */
  costs: boolean;
  /** Logs every message sent to and received from the provider. */
  debug: boolean;
  /** Messages extracted from each source file, in the order the files were found. */
  files: { file: string; messages: ExtractedMessage[] }[];
  /** Project-wide alias for instructions. */
  guidance?: string | undefined;
  /** Project-wide instructions appended to provider prompts. */
  instructions?: string | undefined;
  /** Locales translated in parallel. */
  localeConcurrency: number;
  /** Locales to translate in this run. */
  locales: string[];
  /** Minutes an orphaned registry entry is kept before it is pruned. */
  orphanRetentionMinutes: number;
  /** The current contents of each locale file, keyed by locale. Missing locales start empty. */
  previous: Map<string, LocaleFile>;
  /** Without a provider, missing translations are not requested and stay untranslated. */
  provider?: TranslationProvider | undefined;
  /** Persisted ID registry from the previous run. It is copied, never modified in place. */
  registry: Registry;
  /** Language of the source strings. Hinted `tt()` messages may receive a source-language AI catalogue entry. */
  sourceLocale: string;
  /** Runs the optional heuristic checks on AI translations. See `validation` in the plugin options. */
  validation?: boolean | undefined;
}

/** Result of {@link buildCatalogs}. Nothing has been written to disk yet; the caller persists it. */
export interface CatalogBuildResult {
  /** Sources whose duplicate count changed, so their IDs may have moved. */
  ambiguous: string[];
  /** Locales whose translation threw. Their previous file is left as it was. */
  failures: Map<string, unknown>;
  /** Successful translations, keyed by locale. */
  locales: Map<string, LocaleTranslation>;
  /** Every extracted message with its resolved stable ID, in the same order as the input files. */
  messages: ResolvedMessage[];
  /** Registry entries deleted because they were orphaned for longer than the retention period. */
  pruned: RegistryEntry[];
  /** The updated registry to persist, with reconciled IDs and orphans pruned. */
  registry: Registry;
  /** The source-locale catalogue: each ID mapped to its source text. */
  sourceFile: LocaleFile;
}

/**
 * Records the cost of each successful locale translation in the registry, and copies the source-locale translations
 * into `sourceCatalog`. Failed locales are returned with their reason.
 */
function collectOutcomes(
  outcomes: PromiseSettledResult<LocaleTranslation>[],
  localesToTranslate: string[],
  registry: Registry,
  sourceLocale: string,
  sourceCatalog: Catalog,
): { failures: Map<string, unknown>; locales: Map<string, LocaleTranslation> } {
  const locales = new Map<string, LocaleTranslation>();
  const failures = new Map<string, unknown>();
  outcomes.forEach((outcome, index) => {
    const locale = localesToTranslate[index];
    if (outcome.status === "fulfilled") {
      locales.set(locale, outcome.value);
      for (const call of outcome.value.calls) recordCost(registry, sourceLocale, locale, call);
      if (locale === sourceLocale) {
        for (const [id, text] of Object.entries(outcome.value.file.messages)) sourceCatalog[id] = text;
      }
    } else failures.set(locale, outcome.reason);
  });
  return { failures, locales };
}

/**
 * Copies the registry so reconciliation can change entries without touching the caller's object. Records are flat, so a
 * shallow copy per record is enough.
 */
function copyRegistry(source: Registry): Registry {
  const entries: Registry["entries"] = {};
  for (const [id, entry] of Object.entries(source.entries)) entries[id] = { ...entry };
  const costs: Registry["costs"] = {};
  for (const [id, cost] of Object.entries(source.costs)) costs[id] = { ...cost, ids: [...cost.ids] };
  return { costs, entries, version: source.version };
}

function toRequests(messages: ResolvedMessage[]): TranslationRequest[] {
  return messages.map((m) => ({
    autoPlural: m.autoPlural,
    context: m.component,
    hint: m.hint,
    id: m.id,
    source: m.source,
  }));
}

/**
 * Pure build step: reconciles IDs with the registry, prunes orphans and translates the missing or stale messages for
 * each locale. It does no file IO and does not mutate its input, so the same inputs always produce the same catalogues
 * (apart from the IDs of newly seen messages, which are random).
 */
export async function buildCatalogs(input: CatalogBuildInput): Promise<CatalogBuildResult> {
  const registry = copyRegistry(input.registry);
  const { ambiguous, messages } = reconcile(
    registry,
    input.files.flatMap((f) => f.messages),
  );
  const pruned = pruneOrphans(registry, input.orphanRetentionMinutes);

  const sourceCatalog: Catalog = {};
  for (const m of messages) sourceCatalog[m.id] = m.source;
  const requests = toRequests(messages);

  const hasHintedRequests = requests.some((m) => m.hint !== undefined);
  const localesToTranslate =
    hasHintedRequests && !input.locales.includes(input.sourceLocale)
      ? [...input.locales, input.sourceLocale]
      : input.locales;

  const outcomes = await mapWithConcurrency(localesToTranslate, input.localeConcurrency, (locale) =>
    translateLocale({
      costs: input.costs,
      debug: input.debug,
      ...(input.guidance === undefined ? {} : { guidance: input.guidance }),
      ...(input.instructions === undefined ? {} : { instructions: input.instructions }),
      locale,
      previous: input.previous.get(locale) ?? emptyLocaleFile(),
      provider: input.provider,
      requests: locale === input.sourceLocale ? requests.filter((m) => m.hint !== undefined) : requests,
      sourceLocale: input.sourceLocale,
      validation: input.validation,
    }),
  );
  const { failures, locales } = collectOutcomes(
    outcomes,
    localesToTranslate,
    registry,
    input.sourceLocale,
    sourceCatalog,
  );

  return {
    ambiguous,
    failures,
    locales,
    messages,
    pruned,
    registry,
    sourceFile: { messages: sourceCatalog, sources: {} },
  };
}
