import { loadViteConfig } from "@i18n-works/bundler-vite";
import { CONFIG_FILE_NAME, pluginError } from "@i18n-works/core";
import type { Plugin } from "vite";

import { createAnalogPlugin } from "./plugin.js";

export { analogAdapter, findExternalTemplates, parseAnalog } from "./adapter.js";
export { extractCompiledMessages, remapResolvedMessages } from "./compiled.js";
export { createAnalogPlugin } from "./plugin.js";
export type { AngularTemplateParser, AngularTemplateParseResult } from "./template.js";

/**
 * AnalogJS Vite plugin for i18n-works. Extracts translatable strings from TypeScript code and Angular component
 * templates, translates them and rewrites the compiled JavaScript emitted by `@analogjs/vite-plugin-angular`.
 *
 * Options live in `i18n-works.config.js` in the project root.
 *
 * @example
 *   // vite.config.ts
 *   import analog from "@analogjs/platform";
 *   import angular from "@analogjs/vite-plugin-angular";
 *   import i18nWorks from "@i18n-works/framework-analog";
 *   export default defineConfig({ plugins: [analog(), angular(), i18nWorks()] });
 */
export default function i18nWorks(...legacyOptions: never[]): Plugin {
  if (legacyOptions.length > 0) {
    throw pluginError(
      `i18nWorks() no longer takes options. Move them to ${CONFIG_FILE_NAME} as the default export, then call i18nWorks() with no arguments in vite.config.`,
    );
  }
  return createAnalogPlugin(loadViteConfig);
}
