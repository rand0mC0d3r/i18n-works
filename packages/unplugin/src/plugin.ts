import path from "node:path";

import type { SourceAdapter } from "@i18n-works/core";
import { RUNTIME_MODULE } from "@i18n-works/core";
import { createUnplugin } from "unplugin";
import type { UnpluginInstance, UnpluginOptions } from "unplugin";

import { configureDevServer, hotUpdate } from "./dev-server.js";
import type { LoadEnv, OptionsLoader } from "./options-file.js";
import type { PluginSession } from "./session.js";
import {
  activate,
  applyConfig,
  CONSOLE_REPORT,
  createSession,
  loadCatalogue,
  loadRuntime,
  RUNTIME_MODULE_ID,
} from "./session.js";
import { reporterFor } from "./sync-report.js";
import type { Reporter } from "./sync-report.js";
import { transformFile } from "./transform.js";
import type { TransformOutput } from "./transform.js";

/** Bundlers without a config hook load their options as the CLI loads them: a production build. */
const BUILD_ENV: LoadEnv = { command: "build", mode: "production" };

/** The parts of a webpack or rspack compiler that the plugin reads. Both expose them under `options`. */
interface CompilerLike {
  options: { context?: string; devtool?: unknown };
}

type TransformCode = (
  this: { warn(message: string): void },
  code: string,
  id: string,
) => Promise<null | TransformOutput>;

/** The parts of Rollup's hook context that the plugin logs through. */
interface RollupContext {
  error(message: string): never;
  info(message: string): void;
  warn(message: string): void;
}

/** Loads and validates the options for a build. Watch-mode rebuilds await the same promise, so the file is read once. */
async function prepareBuild(session: PluginSession, loadOptions: OptionsLoader): Promise<void> {
  await applyConfig(session, loadOptions, session.root, BUILD_ENV);
  activate(session, { command: "build", root: session.root }, CONSOLE_REPORT, session.sourcemap);
}

/**
 * Webpack and rspack run module transforms in parallel with `buildStart`, so a module can arrive before the index that
 * covers it. The transform waits for the current indexing run first; Vite and Rollup already await `buildStart`.
 */
function transformHook(session: PluginSession, indexing: () => Promise<void> | undefined): TransformCode {
  return async function transformCode(
    this: { warn(message: string): void },
    code: string,
    id: string,
  ): Promise<null | TransformOutput> {
    await indexing()?.catch(() => undefined);
    return transformFile(session, code, id, (message) => {
      this.warn(message);
    });
  };
}

function esbuildOptions(session: PluginSession): NonNullable<UnpluginOptions["esbuild"]> {
  return {
    config(initialOptions): void {
      session.root = path.resolve(initialOptions.absWorkingDir ?? process.cwd());
      session.sourcemap = Boolean(initialOptions.sourcemap);
    },
  };
}

/**
 * Webpack and rspack hand the plugin its compiler before the build starts, which is where the root and sourcemap come
 * from.
 */
function compilerOverride(session: PluginSession): (compiler: CompilerLike) => void {
  return (compiler): void => {
    session.root = path.resolve(compiler.options.context ?? process.cwd());
    session.sourcemap = Boolean(compiler.options.devtool);
  };
}

/** The parts of webpack's normal module factory that the runtime request is renamed through. */
interface WebpackCompilerLike extends CompilerLike {
  hooks: {
    normalModuleFactory: {
      tap(name: string, hook: (factory: { hooks: { beforeResolve: BeforeResolveHook } }) => void): void;
    };
  };
}

type BeforeResolveHook = { tap(name: string, hook: (data: false | void | { request?: string }) => void): void };

/**
 * Webpack treats `virtual:` requests as URLs with a scheme and skips the resolve hook that unplugin uses. Renaming the
 * runtime request to its resolvable id before resolution lets that hook handle it.
 */
function webpackOverrides(session: PluginSession): (compiler: WebpackCompilerLike) => void {
  const setContext = compilerOverride(session);
  return (compiler): void => {
    setContext(compiler);
    compiler.hooks.normalModuleFactory.tap("i18n-works", (factory) => {
      factory.hooks.beforeResolve.tap("i18n-works", (data) => {
        if (typeof data === "object" && data.request === RUNTIME_MODULE) data.request = RUNTIME_MODULE_ID;
      });
    });
  };
}

/** Vite overrides replace the shared hooks, so each one here sets its own Rollup-style context. */
function viteOverrides(
  session: PluginSession,
  loadOptions: OptionsLoader,
  transformCode: TransformCode,
): NonNullable<UnpluginOptions["vite"]> {
  return {
    async buildStart(): Promise<void> {
      await session.syncer.sync({
        error: (m) => this.error(m),
        info: (m) => this.info(m),
        warn: (m) => this.warn(m),
      });
    },
    closeBundle(): void {
      clearTimeout(session.watchTimer);
    },
    config: (userConfig, env): Promise<void> | void =>
      applyConfig(session, loadOptions, path.resolve(userConfig.root ?? process.cwd()), env),
    configResolved(resolved): void {
      activate(
        session,
        { command: resolved.command, root: resolved.root },
        reporterFor(resolved.logger),
        Boolean(resolved.build.sourcemap),
      );
    },
    configureServer: (devServer): void => {
      configureDevServer(session, devServer);
    },
    handleHotUpdate: ({ file }): Promise<[] | undefined> => hotUpdate(session, file),
    transform: {
      handler: transformCode,
      // Runs before other transforms, so the offsets from indexing still fit the source.
      order: "pre",
    },
  };
}

/**
 * Rollup has no config hook, so its options are loaded on the first build, as esbuild's are. Rollup hooks log through
 * their own context, so errors stop the build and messages reach Rollup's log, as they do for Vite.
 */
function rollupOverrides(session: PluginSession, loadOptions: OptionsLoader): NonNullable<UnpluginOptions["rollup"]> {
  let loaded: Promise<void> | undefined;
  return {
    async buildStart(this: RollupContext): Promise<void> {
      const report: Reporter = {
        error: (m) => this.error(m),
        info: (m) => this.info(m),
        warn: (m) => this.warn(m),
      };
      loaded ??= Promise.resolve(applyConfig(session, loadOptions, session.root, BUILD_ENV));
      await loaded;
      activate(session, { command: "build", root: session.root }, report, session.sourcemap);
      await session.syncer.sync(report);
    },
    // Rollup has no JSON loader, so catalogues are served here. Replacing `load` drops the shared hook, so it is kept.
    async load(id: string): Promise<string | undefined> {
      return loadRuntime(session, id) ?? (await loadCatalogue(session, id));
    },
  };
}

/**
 * Builds the i18n-works plugin for Vite, esbuild, Rollup, webpack and rspack. The options come from `loadOptions`,
 * which each bundler entry point points at its config file. Tests pass their own loader so they can use provider
 * objects that a config file cannot hold. `adapters` parse the framework files, such as Svelte or Astro components,
 * that the plugin translates.
 *
 * Vite loads and validates the options in its `config` hook, so a bad configuration stops Vite before the build starts.
 * The other bundlers have no hook that runs before setup, so their options are loaded on the first build.
 */
export function createI18nWorksUnplugin(
  loadOptions: OptionsLoader,
  adapters: readonly SourceAdapter[] = [],
): UnpluginInstance<undefined, false> {
  return createUnplugin<undefined, false>((): UnpluginOptions => {
    const session = createSession(adapters);
    let buildReady: Promise<void> | undefined;
    let indexing: Promise<void> | undefined;
    const transformCode = transformHook(session, () => indexing);

    return {
      buildStart(): Promise<void> {
        indexing = (async (): Promise<void> => {
          buildReady ??= prepareBuild(session, loadOptions);
          await buildReady;
          await session.syncer.sync(session.report);
        })();
        return indexing;
      },
      enforce: "pre",
      esbuild: esbuildOptions(session),
      load: (id): string | undefined => loadRuntime(session, id),
      loadInclude: (id): boolean => id === RUNTIME_MODULE_ID,
      name: "i18n-works",
      resolveId(id): string | undefined {
        return id === RUNTIME_MODULE || id === RUNTIME_MODULE_ID ? RUNTIME_MODULE_ID : undefined;
      },
      rollup: rollupOverrides(session, loadOptions),
      rspack: compilerOverride(session),
      transform: transformCode,
      vite: viteOverrides(session, loadOptions, transformCode),
      webpack: webpackOverrides(session),
    };
  });
}
