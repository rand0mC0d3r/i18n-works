import path from "node:path";

import { CONFIG_FILE_NAME, pluginMessage, readLocaleFile, sameCatalog } from "@i18n-works/core";

import { needsReloadOnSwitch, RUNTIME_MODULE_ID, UPDATE_EVENT, WATCH_DEBOUNCE_MS } from "./session.js";
import type { DevServer, PluginSession } from "./session.js";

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
  if (runtimeModule !== undefined && runtimeModule !== null) server.moduleGraph.invalidateModule(runtimeModule);
  server.ws.send({ type: "full-reload" });
}

/** Runs a sync and pushes the result to the browser. Errors are logged, not thrown, because this runs from a watcher. */
async function retranslate(session: PluginSession, changedFile?: string): Promise<void> {
  try {
    pushCatalogs(session, await session.syncer.runSync(session.report, changedFile));
    reloadIfRuntimeModeChanged(session);
  } catch (error) {
    session.report.error(pluginMessage(`re-translation failed: ${(error as Error).message}`));
  }
}

// A burst of added or removed files (for example a git checkout) causes one re-index instead of one per file.
function scheduleRetranslate(session: PluginSession): void {
  clearTimeout(session.watchTimer);
  session.watchTimer = setTimeout(() => void retranslate(session), WATCH_DEBOUNCE_MS);
}

async function restartForConfigChange(session: PluginSession, devServer: DevServer, file: string): Promise<void> {
  if (path.resolve(file) !== session.configPath) return;
  try {
    await devServer.restart();
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : String(error);
    session.report.error(pluginMessage(`could not restart after ${CONFIG_FILE_NAME} changed: ${reason}`));
  }
}

export function configureDevServer(session: PluginSession, devServer: DevServer): void {
  session.server = devServer;
  // Adding or removing a file cannot go through handleHotUpdate, so re-index here.
  devServer.watcher.on("add", (file): void => {
    if (session.syncer.isSourceCandidate(file)) scheduleRetranslate(session);
  });
  devServer.watcher.on("unlink", (file): void => {
    if (session.syncer.state.fileMessages.has(path.resolve(file))) scheduleRetranslate(session);
  });
  // Options are read when the server starts, so saving the options file restarts the server to pick them up.
  devServer.watcher.on("change", (file): void => void restartForConfigChange(session, devServer, file));
}

/**
 * True when a catalogue on disk differs from the one in memory. The plugin's own writes match memory, so they are
 * skipped.
 */
async function isHandEditedCatalogue(session: PluginSession, file: string): Promise<boolean> {
  const { catalogFiles, catalogs } = session.syncer.state;
  const resolved = path.resolve(file);
  const locale = Object.keys(catalogFiles).find((name) => catalogFiles[name] === resolved);
  if (locale === undefined) return false;
  const onDisk = await readLocaleFile(resolved);
  return !sameCatalog(catalogs.get(locale), onDisk.messages);
}

export async function hotUpdate(session: PluginSession, file: string): Promise<[] | undefined> {
  const resolved = path.resolve(file);
  // Catalogue writes must not trigger a reload; the new data is pushed over the custom event instead.
  // A hand edit that differs from memory is re-synced, so it is read back as the translation, as other bundlers do on rebuild.
  if (resolved.startsWith(session.syncer.localesDir() + path.sep)) {
    if (await isHandEditedCatalogue(session, resolved)) scheduleRetranslate(session);
    return [];
  }
  if (!session.syncer.state.fileMessages.has(resolved)) return undefined;
  await retranslate(session, resolved);
  return undefined;
}
