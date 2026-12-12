export { mapWithConcurrency, Semaphore } from "./core/concurrency.js";
export { buildCatalogs, type CatalogBuildInput, type CatalogBuildResult } from "./core/engine.js";
export { computeStats, type LocaleStats, type StatsReport } from "./core/stats.js";
export type { LocaleTranslation } from "./core/translate.js";

export { debugLog } from "./debug.js";
export { isPartialTranslationError, PartialTranslationError } from "./errors.js";
export { argumentNames, ICU_PARSER_OPTIONS } from "./icu.js";
export { createFingerprint, normalizeSource } from "./identity/fingerprint.js";
export {
  DEFAULT_ORPHAN_RETENTION_MINUTES,
  parseLocation,
  pruneOrphans,
  reconcile,
  type ReconcileResult,
} from "./identity/registry.js";
export { hashContent } from "./io/files.js";
export { type ExtractionBatch, type ExtractionCacheEntry, IndexState, sameCatalog } from "./io/state.js";
export {
  emptyLocaleFile,
  loadRegistry,
  type LocaleFile,
  localeFilePath,
  pruneLocaleFile,
  readLocaleFile,
  saveRegistry,
  writeLocaleFile,
} from "./io/store.js";
export { locales } from "./locales.js";
export { PLUGIN_PREFIX, pluginError, pluginMessage } from "./messages.js";

export { CONFIG_FILE_NAME, configFilePath, type I18nWorksOptions, validateOptions } from "./options.js";
export { anthropicMessageSchema, chatCompletionSchema, geminiResponseSchema, translationMapSchema } from "./schemas.js";
export type * from "./types.js";
export { safeParse } from "./validator.js";
export type { Schema } from "./validator.js";
export { tpick } from "@i18n-works/runtime";
