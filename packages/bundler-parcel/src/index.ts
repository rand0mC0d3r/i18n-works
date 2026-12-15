import { fileURLToPath } from "node:url";

import { CONFIG_FILE_NAME, pluginError } from "@i18n-works/core";
import { createBundlerRunner, loadNativeConfig } from "@i18n-works/unplugin";

import { createParcelrc, createParcelResolver, createParcelTransformer } from "./shared.js";
import type { ParcelPluginInstance, ParcelrcConfig } from "./shared.js";

export {
  createParcelrc,
  createParcelResolver,
  createParcelTransformer,
  PARCEL_SOURCE_GLOB,
  VIRTUAL_RUNTIME_FILE,
} from "./shared.js";
export type { ParcelPluginInstance, ParcelrcConfig } from "./shared.js";

export interface ParcelPluginConfig {
  /** Builds a `.parcelrc` object with paths resolved relative to `projectRoot` (defaults to `process.cwd()`). */
  parcelrc(projectRoot?: string): ParcelrcConfig;
  /** Parcel 2 Resolver plugin instance for `virtual:i18n-works`. */
  resolver: ParcelPluginInstance;
  /** Absolute path to the compiled Parcel 2 resolver plugin module. */
  resolverPath: string;
  /** Parcel 2 Transformer plugin instance for rewriting `t()` calls. */
  transformer: ParcelPluginInstance;
  /** Absolute path to the compiled Parcel 2 transformer plugin module. */
  transformerPath: string;
}

/**
 * Parcel 2 plugin for i18n-works that extracts translatable strings from source files, translates them and serves the
 * catalogues. Takes no arguments: the options live in `i18n-works.config.js` in the project root. They are read on the
 * first build, and a bad configuration fails that build.
 *
 * @example
 *   // .parcelrc
 *   {
 *   "extends": "@parcel/config-default",
 *   "resolvers": ["./node_modules/@i18n-works/bundler-parcel/dist/resolver.cjs", "..."],
 *   "transformers": {
 *   "*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}": [
 *   "./node_modules/@i18n-works/bundler-parcel/dist/transformer.cjs",
 *   "..."
 *   ]
 *   }
 *   }
 */
export default function i18nWorks(...legacyOptions: never[]): ParcelPluginConfig {
  // Typed as taking no arguments, so this only triggers for JavaScript callers or code that predates the config file.
  if (legacyOptions.length > 0) {
    throw pluginError(
      `i18nWorks() no longer takes options. Move them to ${CONFIG_FILE_NAME} as the default export, then call i18nWorks() with no arguments in your Parcel 2 setup.`,
    );
  }
  const runner = createBundlerRunner(loadNativeConfig);
  const resolverPath = fileURLToPath(new URL("./resolver.cjs", import.meta.url));
  const transformerPath = fileURLToPath(new URL("./transformer.cjs", import.meta.url));
  return {
    parcelrc: (projectRoot = process.cwd()): ParcelrcConfig =>
      createParcelrc(projectRoot, resolverPath, transformerPath),
    resolver: createParcelResolver(loadNativeConfig, [], runner),
    resolverPath,
    transformer: createParcelTransformer(loadNativeConfig, [], runner),
    transformerPath,
  };
}
