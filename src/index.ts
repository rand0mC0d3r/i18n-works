import type { Plugin } from "vite";

import { DEFAULT_ADAPTERS } from "./adapters.js";
import { loadI18nConfig } from "./config-file.js";
import { pluginError } from "./messages.js";
import { CONFIG_FILE_NAME } from "./options.js";
import { createI18nWorksPlugin } from "./plugin.js";

export { AnthropicProvider } from "./ai/anthropic.js";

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

export type { AnthropicOptions } from "./ai/anthropic.js";
export { FallbackProvider } from "./ai/fallback.js";
export { GeminiProvider } from "./ai/gemini.js";
export type { GeminiOptions } from "./ai/gemini.js";
export { OpenAICompatibleProvider } from "./ai/openai.js";
export type { OpenAICompatibleOptions } from "./ai/openai.js";
export { hosted, hostedFromEnv, HostedService, local, localFromEnv, LocalService } from "./ai/presets.js";
export { resolveProvider } from "./ai/resolve.js";
export { PartialTranslationError } from "./errors.js";
export * from "./locales.js";
export type { I18nWorksOptions } from "./options.js";
export { tpick } from "./runtime/pick.js";
export type * from "./types.js";
