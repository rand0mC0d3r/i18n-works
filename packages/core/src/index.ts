export { type AnthropicOptions, AnthropicProvider } from "./ai/anthropic.js";
export { FallbackProvider } from "./ai/fallback.js";
export { type GeminiOptions, GeminiProvider } from "./ai/gemini.js";
export { type OpenAICompatibleOptions, OpenAICompatibleProvider } from "./ai/openai.js";
export { hosted, hostedFromEnv, HostedService, local, localFromEnv, LocalService } from "./ai/presets.js";
export { resolveProvider } from "./ai/resolve.js";

export { findAdapter, type ImportSlot, type SourceAdapter } from "./compiler/adapter.js";
export { type Node, parseScript, type SourceRegion } from "./compiler/ast.js";
export { extractMessages, MODULE_SCOPE } from "./compiler/extract.js";
export { FORMAT_MODULE, RUNTIME_MODULE } from "./compiler/modules.js";
export { parseSource } from "./compiler/parse.js";
export { loadPeer } from "./compiler/peer.js";
export { transformSource } from "./compiler/transform.js";

export { mapWithConcurrency } from "./core/concurrency.js";
export { buildCatalogs, type CatalogBuildInput, type CatalogBuildResult } from "./core/engine.js";
export { computeStats, type LocaleStats, type StatsReport } from "./core/stats.js";
export type { LocaleTranslation } from "./core/translate.js";

export { debugLog } from "./debug.js";
export { PartialTranslationError } from "./errors.js";
export { DEFAULT_ORPHAN_RETENTION_MINUTES, parseLocation, pruneOrphans } from "./identity/registry.js";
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
export { tpick } from "./runtime/pick.js";
export type * from "./types.js";
