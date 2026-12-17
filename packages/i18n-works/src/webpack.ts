import { loadNativeConfig } from "@i18n-works/build";
import { CONFIG_FILE_NAME, pluginError } from "@i18n-works/core";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";
import type { WebpackPluginInstance } from "webpack";

/**
 * Webpack plugin that extracts translatable strings from source files, translates them and serves the catalogues. Takes
 * no arguments: the options live in `i18n-works.config.js` in the project root.
 *
 * @example
 *   // webpack.config.mjs
 *   import i18nWorks from "i18n-works/webpack";
 *   export default { entry: "./src/main.js", output: { path: "dist" }, plugins: [i18nWorks()] };
 */
export default function i18nWorks(...legacyOptions: never[]): WebpackPluginInstance {
  if (legacyOptions.length > 0) {
    throw pluginError(
      `i18nWorks() no longer takes options. Move them to ${CONFIG_FILE_NAME} as the default export, then call i18nWorks() with no arguments in the webpack plugins list.`,
    );
  }
  return createI18nWorksUnplugin(loadNativeConfig).webpack();
}
