import { CONFIG_FILE_NAME, pluginError } from "@i18n-works/core";
import type { Plugin } from "vite";

import { DEFAULT_ADAPTERS } from "./adapters.js";
import { loadI18nConfig } from "./config-file.js";
import { createI18nWorksPlugin } from "./plugin.js";

export { AnthropicProvider } from "@i18n-works/core";

/**
 * Vite plugin that extracts translatable strings from source files, translates them and serves the catalogues. Takes no
 * arguments: the options live in `vite-i18n.config.js` in the Vite root. The options are validated when Vite starts, so
 * a bad configuration fails before the build.
 *
 * @example
 *   // vite.config.ts
 *   import i18nWorks from "i18n-works";
 *   export default defineConfig({ plugins: [i18nWorks()] });
 */
export default function i18nWorks(...legacyOptions: never[]): Plugin {
  // Typed as taking no arguments, so this only triggers for JavaScript callers or code that predates the config file.
  if (legacyOptions.length > 0) {
    throw pluginError(
      `i18nWorks() no longer takes options. Move them to ${CONFIG_FILE_NAME} as the default export, then call i18nWorks() with no arguments in vite.config.`,
    );
  }
  return createI18nWorksPlugin(loadI18nConfig, DEFAULT_ADAPTERS);
}

export type { AnthropicOptions } from "@i18n-works/core";
export { FallbackProvider } from "@i18n-works/core";
export { GeminiProvider } from "@i18n-works/core";
export type { GeminiOptions } from "@i18n-works/core";
export { OpenAICompatibleProvider } from "@i18n-works/core";
export type { OpenAICompatibleOptions } from "@i18n-works/core";
export { hosted, hostedFromEnv, HostedService, local, localFromEnv, LocalService } from "@i18n-works/core";
export { resolveProvider } from "@i18n-works/core";
export { PartialTranslationError } from "@i18n-works/core";
export { locales } from "@i18n-works/core";
export type { I18nWorksOptions } from "@i18n-works/core";
export { tpick } from "@i18n-works/core";
export type {
  CallCost,
  Catalog,
  ExtractedMessage,
  NamedProviders,
  ProviderConfig,
  Registry,
  RegistryEntry,
  ResolvedMessage,
  TranslateInput,
  TranslationProvider,
  TranslationRequest,
  UsageReport,
} from "@i18n-works/core";
