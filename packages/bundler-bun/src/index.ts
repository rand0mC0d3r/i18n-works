import { CONFIG_FILE_NAME, pluginError } from "@i18n-works/core";
import { createI18nWorksUnplugin, DEFAULT_ADAPTERS, loadNativeConfig } from "@i18n-works/unplugin";
import type { BunPlugin } from "bun";

/**
 * Bun plugin that extracts translatable strings from source files, translates them and serves the catalogues. Takes no
 * arguments: the options live in `i18n-works.config.js` in the project root. They are read on the first build, and a
 * bad configuration fails that build.
 *
 * @example
 *   // build.ts
 *   import i18nWorks from "@i18n-works/bundler-bun";
 *   await Bun.build({ entrypoints: ["./src/main.js"], outdir: "dist", plugins: [i18nWorks()] });
 */
export default function i18nWorks(...legacyOptions: never[]): BunPlugin {
  // Typed as taking no arguments, so this only triggers for JavaScript callers or code that predates the config file.
  if (legacyOptions.length > 0) {
    throw pluginError(
      `i18nWorks() no longer takes options. Move them to ${CONFIG_FILE_NAME} as the default export, then call i18nWorks() with no arguments in the Bun.build plugins list.`,
    );
  }
  return createI18nWorksUnplugin(loadNativeConfig, DEFAULT_ADAPTERS).bun();
}
