import { readFile } from "node:fs/promises";

import { MODULE_SCOPE, RUNTIME_MODULE } from "@i18n-works/compiler";
import type { SourceAdapter } from "@i18n-works/compiler";
import { CONFIG_FILE_NAME, configFilePath, pluginError, validateOptions } from "@i18n-works/core";

import type { LoadEnv, OptionsLoader } from "./options-file.js";
import type { Reporter } from "./sync-report.js";
import { Syncer } from "./sync.js";
import type { SyncConfig } from "./sync.js";
import { createRuntimeModule } from "./virtual/runtime.js";

/** HMR event name that carries updated catalogues to the browser in dev. */
export const UPDATE_EVENT = "i18n-works:update";
/** Delay before a burst of file add/remove events triggers one re-index. */
export const WATCH_DEBOUNCE_MS = 150;
/** Id of the runtime module as Vite stores it after resolveId. */
export const RUNTIME_MODULE_ID = `\0${RUNTIME_MODULE}`;

/** State shared by the hooks of one plugin instance. */
export interface PluginSession {
  /** Source adapters for files that are not plain JavaScript, such as Svelte or Astro components. */
  adapters: readonly SourceAdapter[];
  configPath: string;
  /** Logs outside a build's own context, such as watcher re-indexes and transforms. */
  report: Reporter;
  /** Project root that the options file is read from. */
  root: string;
  /** Whether the runtime module last handed to Vite was built with page reloads on locale switch. */
  servedReloadOnSwitch: boolean;
  server: DevServer | undefined;
  /** Whether the bundler writes source maps for this build. */
  sourcemap: boolean;
  syncer: Syncer;
  watchTimer: ReturnType<typeof setTimeout> | undefined;
}

/** The parts of the Vite dev server that the plugin uses, so the core does not depend on Vite. */
export interface DevServer {
  moduleGraph: {
    getModuleById(id: string): unknown;
    invalidateModule(module: unknown): void;
  };
  restart(): Promise<void>;
  watcher: { on(event: "add" | "change" | "unlink", handler: (file: string) => void): unknown };
  ws: { send(payload: unknown): void };
}

/**
 * Reports through the console for bundlers whose start hooks have no error channel, such as esbuild, webpack and
 * rspack. Errors throw, which fails the build.
 */
export const CONSOLE_REPORT: Reporter = {
  error: (message) => {
    throw pluginError(message);
  },
  info: (message) => console.info(message),
  warn: (message) => console.warn(message),
};

export function createSession(adapters: readonly SourceAdapter[]): PluginSession {
  // Filled in by the bundler-specific hooks, which run before any hook that uses the syncer.
  return {
    adapters,
    configPath: "",
    report: CONSOLE_REPORT,
    root: process.cwd(),
    servedReloadOnSwitch: false,
    server: undefined,
    sourcemap: false,
    watchTimer: undefined,
  } as PluginSession;
}

function applyOptions(session: PluginSession, root: string, options: unknown): void {
  validateOptions(options);
  session.syncer = new Syncer(options, session.adapters);
  session.configPath = configFilePath(root);
  session.root = root;
}

export function applyConfig(
  session: PluginSession,
  loadOptions: OptionsLoader,
  root: string,
  env: LoadEnv,
): Promise<void> | void {
  // The file loader returns a promise. A loader that returns the options directly is applied straight away.
  const loaded = loadOptions(root, env);
  if (loaded instanceof Promise) return loaded.then((options) => applyOptions(session, root, options));
  applyOptions(session, root, loaded);
  return undefined;
}

/** Hands the resolved build settings to the syncer and rejects a selected locale that the config does not list. */
export function activate(session: PluginSession, config: SyncConfig, report: Reporter, sourcemap: boolean): void {
  session.report = report;
  session.sourcemap = sourcemap;
  session.syncer.attach(config);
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
export function needsReloadOnSwitch(syncer: Syncer): boolean {
  if (syncer.delivery !== "runtime") return false;
  for (const messages of syncer.state.fileMessages.values()) {
    if (messages.some((message) => message.component === MODULE_SCOPE)) return true;
  }
  return false;
}

export function loadRuntime(session: PluginSession, id: string): string | undefined {
  if (id !== RUNTIME_MODULE_ID) return undefined;
  session.servedReloadOnSwitch = needsReloadOnSwitch(session.syncer);
  return createRuntimeModule(
    session.syncer.state.catalogFiles,
    session.syncer.sourceLocale,
    session.servedReloadOnSwitch,
    session.syncer.isServing(),
  );
}

/** Catalogues and config files watched so edits trigger a rebuild. */
export function watchedFiles(session: PluginSession): string[] {
  const config = session.configPath === "" ? [] : [session.configPath];
  return [...Object.values(session.syncer.state.catalogFiles), ...config];
}

/** Serves a catalogue JSON file as a JavaScript module, for bundlers that cannot parse JSON without a plugin. */
export async function loadCatalogue(session: PluginSession, id: string): Promise<string | undefined> {
  if (!Object.values(session.syncer.state.catalogFiles).includes(id)) return undefined;
  return `export default ${await readFile(id, "utf8")};`;
}
