export {
  createTurbopackLoader,
  createTurbopackRuntimeLoader,
  TURBOPACK_RUNTIME_GLOB,
  TURBOPACK_SOURCE_GLOB,
  withTurbopack,
} from "./turbopack.js";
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
} from "./turbopack.js";
export { type NextConfig, type NextWebpackConfig, type NextWebpackContext, withI18nWorks } from "./webpack.js";
