import { CONFIG_FILE_NAME, pluginError } from "@i18n-works/core";
import { createI18nWorksUnplugin, DEFAULT_ADAPTERS } from "@i18n-works/unplugin";
import type { Plugin } from "vite";

import { loadViteConfig } from "./config-file.js";

export { loadViteConfig } from "./config-file.js";

/**
 * Vite plugin that extracts translatable strings from source files, translates them and serves the catalogues. Takes no
 * arguments: the options live in `i18n-works.config.js` in the Vite root. The options are validated when Vite starts,
 * so a bad configuration fails before the build.
 *
 * @example
 *   // vite.config.ts
 *   import i18nWorks from "@i18n-works/bundler-vite";
 *   export default defineConfig({ plugins: [i18nWorks()] });
 */
export default function i18nWorks(...legacyOptions: never[]): Plugin {
  // Typed as taking no arguments, so this only triggers for JavaScript callers or code that predates the config file.
  if (legacyOptions.length > 0) {
    throw pluginError(
      `i18nWorks() no longer takes options. Move them to ${CONFIG_FILE_NAME} as the default export, then call i18nWorks() with no arguments in vite.config.`,
    );
  }
  return createI18nWorksUnplugin(loadViteConfig, DEFAULT_ADAPTERS).vite();
}
