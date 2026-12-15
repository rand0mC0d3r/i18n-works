import { CONFIG_FILE_NAME, pluginError } from "@i18n-works/core";

import { TURBOPACK_RUNTIME_GLOB, TURBOPACK_SOURCE_GLOB } from "./shared.js";
import type { TurbopackOptions, TurbopackRuleConfigCollection, TurbopackRuleConfigItem } from "./shared.js";

export {
  createTurbopackLoader,
  createTurbopackRuntimeLoader,
  TURBOPACK_RUNTIME_GLOB,
  TURBOPACK_SOURCE_GLOB,
} from "./shared.js";
export type {
  TurbopackLoader,
  TurbopackLoaderCallback,
  TurbopackLoaderContext,
  TurbopackLoaderItem,
  TurbopackOptions,
  TurbopackResolveAliasValue,
  TurbopackRuleCondition,
  TurbopackRuleConfigCollection,
  TurbopackRuleConfigItem,
} from "./shared.js";

const LOADER_SPECIFIER = "@i18n-works/bundler-turbopack/loader";
const RUNTIME_LOADER_SPECIFIER = "@i18n-works/bundler-turbopack/runtime-loader";
const VIRTUAL_RUNTIME_SPECIFIER = "@i18n-works/bundler-turbopack/virtual-runtime";

function mergeRule(
  existing: TurbopackRuleConfigCollection | undefined,
  added: TurbopackRuleConfigItem,
): TurbopackRuleConfigCollection {
  if (existing === undefined) return added;
  return Array.isArray(existing) ? [...existing, added] : [existing, added];
}

/**
 * Turbopack configuration plugin that extracts translatable strings from source files, translates them and serves the
 * catalogues through Turbopack's loader rules and `resolveAlias`. Takes no arguments: the options live in
 * `i18n-works.config.js` in the project root.
 *
 * @example
 *   // next.config.mjs
 *   import i18nWorks from "@i18n-works/bundler-turbopack";
 *   export default { turbopack: i18nWorks() };
 */
export default function i18nWorks(...legacyOptions: never[]): TurbopackOptions {
  // Typed as taking no arguments, so this only triggers for JavaScript callers or code that predates the config file.
  if (legacyOptions.length > 0) {
    throw pluginError(
      `i18nWorks() no longer takes options. Move them to ${CONFIG_FILE_NAME} as the default export, then call i18nWorks() with no arguments in your turbopack config.`,
    );
  }
  return {
    resolveAlias: {
      "i18n-works/runtime": "@i18n-works/runtime",
      "virtual:i18n-works": VIRTUAL_RUNTIME_SPECIFIER,
    },
    rules: {
      [TURBOPACK_RUNTIME_GLOB]: {
        as: "*.js",
        condition: {
          path: /bundler-turbopack[/\\]dist[/\\]virtual-runtime\.js$/u,
        },
        loaders: [RUNTIME_LOADER_SPECIFIER],
      },
      [TURBOPACK_SOURCE_GLOB]: {
        condition: {
          all: [{ not: "foreign" }, { content: /virtual:i18n-works/u }],
        },
        loaders: [LOADER_SPECIFIER],
      },
    },
  };
}

/**
 * Merges the i18n-works Turbopack aliases and loader rules into an existing `turbopack` config object without
 * overwriting user-defined aliases or rules.
 */
export function withTurbopack(existing: TurbopackOptions = {}): TurbopackOptions {
  const base = i18nWorks();
  const existingRules = existing.rules ?? {};
  const mergedRules: Record<string, TurbopackRuleConfigCollection> = { ...existingRules };
  for (const [glob, rule] of Object.entries(base.rules ?? {})) {
    mergedRules[glob] = mergeRule(existingRules[glob], rule as TurbopackRuleConfigItem);
  }
  return {
    ...existing,
    resolveAlias: {
      ...existing.resolveAlias,
      ...base.resolveAlias,
    },
    rules: mergedRules,
  };
}
