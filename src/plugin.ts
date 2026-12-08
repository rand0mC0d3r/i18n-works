import path from "node:path";

import type { ConfigEnv, Plugin, ResolvedConfig, ViteDevServer } from "vite";

import type { SourceAdapter } from "./compiler/adapter.js";
import { MODULE_SCOPE } from "./compiler/extract.js";
import { RUNTIME_MODULE } from "./compiler/modules.js";
import { transformSource } from "./compiler/transform.js";
import type { OptionsLoader } from "./config-file.js";
import { hashContent } from "./io/files.js";
import { pluginError, pluginMessage } from "./messages.js";
import { CONFIG_FILE_NAME, configFilePath, validateOptions } from "./options.js";
import { reporterFor, Syncer } from "./sync.js";
import { createRuntimeModule } from "./virtual/runtime.js";

/** HMR event name that carries updated catalogues to the browser in dev. */
const UPDATE_EVENT = "i18n-works:update";
/** Delay before a burst of file add/remove events triggers one re-index. */
const WATCH_DEBOUNCE_MS = 150;
/** Id of the runtime module as Vite stores it after resolveId. */
const RUNTIME_MODULE_ID = `\0${RUNTIME_MODULE}`;

/** State shared by the hooks of one plugin instance. */
interface PluginSession {
  /** Source adapters for files that are not plain JavaScript, such as Svelte or Astro components. */
  adapters: readonly SourceAdapter[];
  config: ResolvedConfig;
  configPath: string;
  /** Whether the runtime module last handed to Vite was built with page reloads on locale switch. */
  servedReloadOnSwitch: boolean;
  server: undefined | ViteDevServer;
  syncer: Syncer;
  watchTimer: ReturnType<typeof setTimeout> | undefined;
}

type TransformOutput = ReturnType<typeof transformSource>;

function applyOptions(session: PluginSession, root: string, options: unknown): void {
  validateOptions(options);
  session.syncer = new Syncer(options, session.adapters);
  session.configPath = configFilePath(root);
}

function applyConfig(
  session: PluginSession,
  loadOptions: OptionsLoader,
  userConfig: { root?: string },
  env: ConfigEnv,
): Promise<void> | void {
  const root = path.resolve(userConfig.root ?? process.cwd());
  // The file loader returns a promise. A loader that returns the options directly is applied straight away.
  const loaded = loadOptions(root, env);
  if (loaded instanceof Promise) return loaded.then((options) => applyOptions(session, root, options));
  applyOptions(session, root, loaded);
  return undefined;
}

function configureResolved(session: PluginSession, resolved: ResolvedConfig): void {
  session.config = resolved;
  session.syncer.attach(resolved);
  const selected = session.syncer.selectedLocale();
  if (selected !== session.syncer.sourceLocale && !session.syncer.locales.includes(selected)) {
    throw pluginError(
      `locale "${selected}" is not one of the configured locales (${session.syncer.locales.join(", ")}). Add it to locales in ${CONFIG_FILE_NAME}, or choose one of those locales for the locale option or the I18N_WORKS_LOCALE variable.`,
    );
  }
}

/**
 * Runtime delivery with a `t()` call at module scope needs the locale known before any module runs, and a reload on
 * switch, because that text is translated once at import time.
 */
function needsReloadOnSwitch(syncer: Syncer): boolean {
  if (syncer.delivery !== "runtime") return false;
  for (const messages of syncer.state.fileMessages.values()) {
    if (messages.some((message) => message.component === MODULE_SCOPE)) return true;
  }
  return false;
}

function loadRuntime(session: PluginSession, id: string): string | undefined {
  if (id !== RUNTIME_MODULE_ID) return undefined;
  session.servedReloadOnSwitch = needsReloadOnSwitch(session.syncer);
  return createRuntimeModule(
    session.syncer.state.catalogFiles,
    session.syncer.sourceLocale,
    session.servedReloadOnSwitch,
  );
}

/** Sends the catalogues that changed to the browser over HMR, so a dev page updates without a reload. */
function pushCatalogs(session: PluginSession, locales: string[]): void {
  if (locales.length === 0) return;
  session.server?.ws.send({
    data: {
      catalogs: Object.fromEntries(locales.map((locale) => [locale, session.syncer.state.catalogs.get(locale)])),
    },
    event: UPDATE_EVENT,
    type: "custom",
  });
}

/**
 * The runtime module is generated once and cached by Vite. When a sync adds or removes module-scope messages, the
 * cached copy is stale, so it is dropped and the page reloads to fetch it again.
 */
function reloadIfRuntimeModeChanged(session: PluginSession): void {
  const { server } = session;
  if (!server || needsReloadOnSwitch(session.syncer) === session.servedReloadOnSwitch) return;
  const runtimeModule = server.moduleGraph.getModuleById(RUNTIME_MODULE_ID);
  if (runtimeModule) server.moduleGraph.invalidateModule(runtimeModule);
  server.ws.send({ type: "full-reload" });
}

/** Runs a sync and pushes the result to the browser. Errors are logged, not thrown, because this runs from a watcher. */
async function retranslate(session: PluginSession, changedFile?: string): Promise<void> {
  try {
    pushCatalogs(session, await session.syncer.runSync(reporterFor(session.config.logger), changedFile));
    reloadIfRuntimeModeChanged(session);
  } catch (error) {
    session.config.logger.error(pluginMessage(`re-translation failed: ${(error as Error).message}`));
  }
}

// A burst of added or removed files (for example a git checkout) causes one re-index instead of one per file.
function scheduleRetranslate(session: PluginSession): void {
  clearTimeout(session.watchTimer);
  session.watchTimer = setTimeout(() => void retranslate(session), WATCH_DEBOUNCE_MS);
}

async function restartForConfigChange(session: PluginSession, devServer: ViteDevServer, file: string): Promise<void> {
  if (path.resolve(file) !== session.configPath) return;
  try {
    await devServer.restart();
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    session.config.logger.error(pluginMessage(`could not restart after ${CONFIG_FILE_NAME} changed: ${reason}`));
  }
}

function configureDevServer(session: PluginSession, devServer: ViteDevServer): void {
  session.server = devServer;
  // Adding or removing a file cannot go through handleHotUpdate, so re-index here.
  devServer.watcher.on("add", (file) => {
    if (session.syncer.isSourceCandidate(file)) scheduleRetranslate(session);
  });
  devServer.watcher.on("unlink", (file) => {
    if (session.syncer.state.fileMessages.has(file)) scheduleRetranslate(session);
  });
  // Options are read when the server starts, so saving the options file restarts the server to pick them up.
  devServer.watcher.on("change", (file) => void restartForConfigChange(session, devServer, file));
}

async function hotUpdate(session: PluginSession, file: string): Promise<[] | undefined> {
  // Catalogue writes must not trigger a reload; the new data is pushed over the custom event instead.
  if (file.startsWith(session.syncer.localesDir() + path.sep)) return [];
  if (!session.syncer.state.fileMessages.has(file)) return undefined;
  await retranslate(session, file);
  return undefined;
}

async function transformFile(
  session: PluginSession,
  code: string,
  id: string,
  warn: (message: string) => void,
): Promise<null | TransformOutput> {
  const { syncer } = session;
  const [file] = id.split("?");
  if (!syncer.state.fileMessages.has(file)) return null;
  // Hashed once: the same hash decides whether the index is stale and whether the messages still fit this code.
  const codeHash = hashContent(code);
  if (codeHash !== syncer.state.hashOf(file)) {
    // The file changed after it was indexed, e.g. the watcher has not fired yet; re-index once.
    await syncer.runSync(reporterFor(session.config.logger), file);
  }
  const messages = syncer.state.fileMessages.get(file);
  if (!messages || codeHash !== syncer.state.hashOf(file)) {
    if (!syncer.state.warnedFiles.has(file)) {
      syncer.state.warnedFiles.add(file);
      warn(pluginMessage(`${file} changed while it was being indexed; its messages are left untranslated.`));
    }
    return null;
  }
  // A module with no messages comes out unchanged, so there is nothing to transform.
  if (messages.length === 0) return null;
  const locale = syncer.isServing() ? syncer.sourceLocale : syncer.selectedLocale();
  // The dev server always uses source maps; a build only needs them when Vite writes sourcemaps.
  const withMap = syncer.isServing() || Boolean(session.config.build.sourcemap);
  const result = transformSource(
    code,
    file,
    messages,
    locale,
    syncer.state.catalogs.get(locale) ?? {},
    syncer.delivery === "runtime",
    syncer.sourceLocale,
    withMap,
    session.adapters,
  );
  return { code: result.code, map: result.map };
}

/**
 * Builds the Vite plugin. The options come from `loadOptions`, which `i18nWorks()` points at `vite-i18n.config.js`.
 * Tests pass their own loader so they can use provider objects that a config file cannot hold. `adapters` parse the
 * framework files, such as Svelte or Astro components, that the plugin translates.
 *
 * Options are loaded and validated in the `config` hook, so a bad configuration stops Vite before the build starts.
 */
export function createI18nWorksPlugin(loadOptions: OptionsLoader, adapters: readonly SourceAdapter[] = []): Plugin {
  // `config` and `configResolved` fill in `syncer` and `config`, and Vite runs them before any other hook.
  const session = {
    adapters,
    configPath: "",
    servedReloadOnSwitch: false,
    server: undefined,
    watchTimer: undefined,
  } as PluginSession;

  return {
    async buildStart(): Promise<void> {
      await session.syncer.sync({ error: (m) => this.error(m), info: (m) => this.info(m), warn: (m) => this.warn(m) });
    },
    closeBundle(): void {
      clearTimeout(session.watchTimer);
    },
    config: (userConfig, env) => applyConfig(session, loadOptions, userConfig, env),
    configResolved: (resolved) => configureResolved(session, resolved),
    configureServer: (devServer) => configureDevServer(session, devServer),
    enforce: "pre",
    handleHotUpdate: ({ file }) => hotUpdate(session, file),
    load: (id) => loadRuntime(session, id),
    name: "i18n-works",
    resolveId(id): string | undefined {
      if (id === RUNTIME_MODULE) return `\0${RUNTIME_MODULE}`;
      return undefined;
    },
    transform: {
      handler(code, id): Promise<null | TransformOutput> {
        return transformFile(session, code, id, (message) => this.warn(message));
      },
      // Runs before other transforms: Astro compiles .astro files to JS in its own pre transform, and the indexed offsets only fit the source.
      order: "pre",
    },
  };
}
