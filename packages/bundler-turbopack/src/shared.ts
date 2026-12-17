import path from "node:path";

import { FORMAT_MODULE } from "@i18n-works/compiler";
import type { SourceAdapter } from "@i18n-works/compiler";
import { createBundlerRunner, loadNativeConfig } from "@i18n-works/unplugin";
import type { BundlerRunner, OptionsLoader, Reporter } from "@i18n-works/unplugin";

/** Glob covering JavaScript and TypeScript source files rewritten by the Turbopack loader. */
export const TURBOPACK_SOURCE_GLOB = "*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}";
/** Glob matching the sentinel file aliased from `virtual:i18n-works`. */
export const TURBOPACK_RUNTIME_GLOB = "**/virtual-runtime.js";
/** Package subpath that re-exports `@i18n-works/runtime` from this plugin's own dependencies for strict pnpm installs. */
const TURBOPACK_RUNTIME_SPECIFIER = "@i18n-works/bundler-turbopack/runtime";

function rewriteRuntimeSpecifier(code: string): string {
  return code.replaceAll(`from "${FORMAT_MODULE}"`, `from "${TURBOPACK_RUNTIME_SPECIFIER}"`);
}

export type TurbopackLoaderItem =
  | string
  | {
      loader: string;
      options?: Record<string, unknown>;
    };

export type TurbopackRuleCondition =
  | "browser"
  | "development"
  | "edge-light"
  | "foreign"
  | "node"
  | "production"
  | { all: TurbopackRuleCondition[] }
  | { any: TurbopackRuleCondition[] }
  | { content?: RegExp; contentType?: RegExp | string; path?: RegExp | string; query?: RegExp | string }
  | { not: TurbopackRuleCondition };

export interface TurbopackRuleConfigItem {
  as?: string;
  condition?: TurbopackRuleCondition;
  loaders?: TurbopackLoaderItem[];
  type?: string;
}

export type TurbopackRuleConfigCollection = (TurbopackLoaderItem | TurbopackRuleConfigItem)[] | TurbopackRuleConfigItem;

export type TurbopackResolveAliasValue = false | Record<string, false | string | string[]> | string | string[];

export interface TurbopackOptions {
  [key: string]: unknown;
  resolveAlias?: Record<string, TurbopackResolveAliasValue>;
  rules?: Record<string, TurbopackRuleConfigCollection>;
}

export type TurbopackLoaderCallback = (error: Error | null, content?: Buffer | string, sourceMap?: unknown) => void;

export interface TurbopackLoaderContext {
  addDependency?: (file: string) => void;
  async(): TurbopackLoaderCallback;
  emitWarning?: (warning: Error) => void;
  resourcePath?: string;
  rootContext?: string;
  sourceMap?: boolean;
}

export type TurbopackLoader = (this: TurbopackLoaderContext, source: Buffer | string) => void;

function loaderReporter(context: TurbopackLoaderContext): Reporter {
  return {
    error: (message: string): never => {
      throw new Error(message);
    },
    info: (message: string): void => {
      console.info(message);
    },
    warn: (message: string): void => {
      if (context.emitWarning === undefined) console.warn(message);
      else context.emitWarning(new Error(message));
    },
  };
}

function registerDependencies(context: TurbopackLoaderContext, files: readonly string[]): void {
  if (context.addDependency === undefined) return;
  for (const file of files) context.addDependency(file);
}

async function runTransformLoader(
  runner: BundlerRunner,
  context: TurbopackLoaderContext,
  source: Buffer | string,
  finish: TurbopackLoaderCallback,
): Promise<void> {
  const root = context.rootContext ?? process.cwd();
  const filePath = context.resourcePath ?? "";
  const text = typeof source === "string" ? source : source.toString("utf8");
  const sourcemap = Boolean(context.sourceMap);
  const report = loaderReporter(context);
  try {
    const session = await runner.ensureSynced(root, { report, sourcemap });
    registerDependencies(context, runner.watchedFiles(session));
    const result = await runner.transform(session, text, filePath, report.warn);
    if (result === null) {
      finish(null, text);
      return;
    }
    finish(null, rewriteRuntimeSpecifier(result.code), result.map ?? undefined);
  } catch (error: unknown) {
    finish(error instanceof Error ? error : new Error(String(error)));
  }
}

async function runRuntimeLoader(
  runner: BundlerRunner,
  context: TurbopackLoaderContext,
  finish: TurbopackLoaderCallback,
): Promise<void> {
  const root = context.rootContext ?? process.cwd();
  const report = loaderReporter(context);
  const resourceDir = context.resourcePath === undefined ? root : path.dirname(context.resourcePath);
  try {
    const session = await runner.ensureSynced(root, { report, sourcemap: false });
    registerDependencies(context, runner.watchedFiles(session));
    const code = rewriteRuntimeSpecifier(runner.loadRuntimeCode(session, { relativeTo: resourceDir }));
    finish(null, code);
  } catch (error: unknown) {
    finish(error instanceof Error ? error : new Error(String(error)));
  }
}

/**
 * Creates a webpack-compatible Turbopack loader that indexes the project from `i18n-works.config.js` and transforms
 * `t()` / `tt()` / `tauto()` calls in each matched module.
 */
export function createTurbopackLoader(
  loadOptions: OptionsLoader = loadNativeConfig,
  adapters: readonly SourceAdapter[] = [],
  sharedRunner?: BundlerRunner,
): TurbopackLoader {
  const runner = sharedRunner ?? createBundlerRunner(loadOptions, adapters);
  return function i18nWorksTurbopackLoader(this: TurbopackLoaderContext, source: Buffer | string): void {
    const finish = this.async();
    void runTransformLoader(runner, this, source, finish);
  };
}

/**
 * Creates a webpack-compatible Turbopack loader that replaces the sentinel `virtual-runtime.js` module with the
 * generated `virtual:i18n-works` browser runtime and registers all catalogues and `i18n-works.config.js` as
 * dependencies.
 */
export function createTurbopackRuntimeLoader(
  loadOptions: OptionsLoader = loadNativeConfig,
  adapters: readonly SourceAdapter[] = [],
  sharedRunner?: BundlerRunner,
): TurbopackLoader {
  const runner = sharedRunner ?? createBundlerRunner(loadOptions, adapters);
  return function i18nWorksTurbopackRuntimeLoader(this: TurbopackLoaderContext): void {
    const finish = this.async();
    void runRuntimeLoader(runner, this, finish);
  };
}
