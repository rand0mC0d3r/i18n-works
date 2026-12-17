import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { FORMAT_MODULE, RUNTIME_MODULE } from "@i18n-works/compiler";
import type { SourceAdapter } from "@i18n-works/compiler";
import { configFilePath, hashContent } from "@i18n-works/core";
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
import type { Syncer } from "./sync.js";
import { transformFile } from "./transform.js";
import type { TransformOutput } from "./transform.js";

/** Bundlers without a config hook load their options as the CLI loads them: a production build. */
const BUILD_ENV: LoadEnv = { command: "build", mode: "production" };

/** Optional behavior flags for {@link createI18nWorksUnplugin}. */
export interface CreateUnpluginOptions {
  /** When true, only transform files that already have indexed messages (used by Next.js webpack integration). */
  onlyIndexed?: boolean;
}

/** Resolves `@i18n-works/runtime` lazily so transformed files resolve without hoisting or umbrella dependencies. */
function resolveRuntimePackage(): string | undefined {
  return typeof import.meta.resolve === "function" ? fileURLToPath(import.meta.resolve(FORMAT_MODULE)) : undefined;
}

/** The parts of a webpack or rspack compiler that the plugin reads. Both expose them under `options`. */
interface CompilerLike {
  hooks: {
    afterCompile: { tap(name: string, hook: (compilation: WatchedCompilation) => void): void };
  };
  options: { context?: string; devtool?: unknown };
}

/** The part of a webpack or rspack compilation that records the files a build depends on. */
interface WatchedCompilation {
  fileDependencies: { add(file: string): unknown };
}

type TransformCode = (
  this: { addWatchFile(file: string): void; warn(message: string): void },
  code: string,
  id: string,
) => Promise<null | TransformOutput>;

/** The parts of Rollup's hook context that the plugin logs through and registers watched files with. */
interface RollupContext {
  addWatchFile(file: string): void;
  error(message: string): never;
  info(message: string): void;
  warn(message: string): void;
}

/**
 * Catalogues are build inputs: a rebuild reads them back as the previous translations, so a hand edit is kept on the
 * next sync. The options file is read on each rebuild, so editing it also needs one. Watching both makes the bundler
 * rebuild when either changes.
 */
export function watchedFiles(session: PluginSession): string[] {
  const config = session.configPath === "" ? [] : [session.configPath];
  return [...Object.values(session.syncer.state.catalogFiles), ...config];
}

/**
 * Hash of the options file's contents, or undefined when there is no file, such as for a loader that builds options in
 * code.
 */
async function optionsFingerprint(root: string): Promise<string | undefined> {
  try {
    return hashContent(await readFile(configFilePath(root), "utf8"));
  } catch {
    return undefined;
  }
}

/**
 * Returns a function that applies the options whenever the file differs from the last version applied. Each build calls
 * it, so edits to the config take effect on rebuild and a fixed file recovers from a broken one. A failed load is not
 * remembered, so the next build retries it. Concurrent calls queue, so each change is applied once.
 */
function optionsReloader(session: PluginSession, loadOptions: OptionsLoader): () => Promise<void> {
  let applied: undefined | { fingerprint: string | undefined };
  let queue: Promise<void> = Promise.resolve();
  const apply = async (): Promise<void> => {
    const fingerprint = await optionsFingerprint(session.root);
    if (applied !== undefined && applied.fingerprint === fingerprint) return;
    await applyConfig(session, loadOptions, session.root, BUILD_ENV);
    applied = { fingerprint };
  };
  return (): Promise<void> => {
    const run = queue.then(apply);
    queue = run.catch(() => undefined);
    return run;
  };
}

/**
 * Webpack and rspack run module transforms in parallel with `buildStart`, so a module can arrive before the index that
 * covers it. The transform waits for the current indexing run first; Vite and Rollup already await `buildStart`.
 */
function transformHook(session: PluginSession, indexing: () => Promise<void> | undefined): TransformCode {
  return async function transformCode(
    this: { addWatchFile(file: string): void; warn(message: string): void },
    code: string,
    id: string,
  ): Promise<null | TransformOutput> {
    await indexing()?.catch(() => undefined);
    // Each module records the watch files here, because esbuild cannot add them in `buildStart`.
    for (const file of watchedFiles(session)) this.addWatchFile(file);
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
 * Bun hands the plugin its build config in `setup`, before `buildStart`, which is where the root and sourcemap come
 * from. Bun's `sourcemap` is `"none"` when maps are off, so only the other values turn them on.
 */
function bunOverrides(session: PluginSession): NonNullable<UnpluginOptions["bun"]> {
  return {
    setup(build): void {
      session.root = path.resolve(build.config.root ?? process.cwd());
      const { sourcemap } = build.config;
      session.sourcemap = sourcemap !== undefined && sourcemap !== false && sourcemap !== "none";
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
    // Each compilation starts with an empty dependency list, so the catalogues are added to every one.
    compiler.hooks.afterCompile.tap("i18n-works", (compilation) => {
      for (const file of watchedFiles(session)) compilation.fileDependencies.add(file);
    });
  };
}

/** The parts of webpack's normal module factory that the runtime request is renamed through. */
interface WebpackCompilerLike extends CompilerLike {
  hooks: CompilerLike["hooks"] & {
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
      try {
        await session.syncer.sync({
          error: (m) => this.error(m),
          info: (m) => this.info(m),
          warn: (m) => this.warn(m),
        });
      } finally {
        for (const file of watchedFiles(session)) this.addWatchFile(file);
      }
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
 * Rollup has no config hook, so its options are loaded on the first build and reloaded when the file changes, as
 * esbuild's are. Rollup hooks log through their own context, so errors stop the build and messages reach Rollup's log,
 * as they do for Vite.
 */
function rollupOverrides(session: PluginSession, reload: () => Promise<void>): NonNullable<UnpluginOptions["rollup"]> {
  return {
    async buildStart(this: RollupContext): Promise<void> {
      const report: Reporter = {
        error: (m) => this.error(m),
        info: (m) => this.info(m),
        warn: (m) => this.warn(m),
      };
      await reload();
      activate(session, { command: "build", root: session.root }, report, session.sourcemap);
      try {
        await session.syncer.sync(report);
      } finally {
        for (const file of watchedFiles(session)) this.addWatchFile(file);
      }
    },
    // Rollup has no JSON loader, so catalogues are served here. Replacing `load` drops the shared hook, so it is kept.
    async load(id: string): Promise<string | undefined> {
      return loadRuntime(session, id) ?? (await loadCatalogue(session, id));
    },
  };
}

/**
 * Builds the i18n-works plugin for Vite, esbuild, Rollup, webpack, rspack and Bun. Options come from `loadOptions`,
 * while `adapters` parse framework files (such as Svelte or Astro components). Vite validates options in its `config`
 * hook; other bundlers load them on the first build.
 */
export function createI18nWorksUnplugin(
  loadOptions: OptionsLoader,
  adapters: readonly SourceAdapter[] = [],
  options: CreateUnpluginOptions = {},
): UnpluginInstance<undefined, false> {
  return createUnplugin<undefined, false>((): UnpluginOptions => {
    const session = createSession(adapters);
    const reload = optionsReloader(session, loadOptions);
    let indexing: Promise<void> | undefined;
    const transformCode = transformHook(session, () => indexing);

    return {
      buildStart(): Promise<void> {
        indexing = (async (): Promise<void> => {
          await reload();
          activate(session, { command: "build", root: session.root }, CONSOLE_REPORT, session.sourcemap);
          await session.syncer.sync(session.report);
        })();
        return indexing;
      },
      bun: bunOverrides(session),
      enforce: "pre",
      esbuild: esbuildOptions(session),
      load: (id): string | undefined => loadRuntime(session, id),
      loadInclude: (id): boolean => id === RUNTIME_MODULE_ID,
      name: "i18n-works",
      resolveId(id): string | undefined {
        if (id === RUNTIME_MODULE || id === RUNTIME_MODULE_ID) return RUNTIME_MODULE_ID;
        if (id === FORMAT_MODULE) return resolveRuntimePackage();
        return undefined;
      },
      rollup: rollupOverrides(session, reload),
      rspack: compilerOverride(session),
      transform: transformCode,
      transformInclude(id): boolean {
        if (options.onlyIndexed !== true) return true;
        const syncer = Reflect.get(session, "syncer") as Syncer | undefined;
        return syncer?.state.fileMessages.has(id.split("?")[0]) ?? false;
      },
      vite: viteOverrides(session, loadOptions, transformCode),
      webpack: webpackOverrides(session),
    };
  });
}
