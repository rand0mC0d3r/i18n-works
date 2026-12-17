import { transformSource } from "@i18n-works/compiler";
import { hashContent, pluginMessage } from "@i18n-works/core";

import type { PluginSession } from "./session.js";

export type TransformOutput = ReturnType<typeof transformSource>;

export async function transformFile(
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
    await syncer.runSync(session.report, file);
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
  const withMap = syncer.isServing() || session.sourcemap;
  const adapters = await syncer.adaptersFor(file);
  const result = transformSource(
    code,
    file,
    messages,
    locale,
    syncer.state.catalogs.get(locale) ?? {},
    syncer.delivery === "runtime",
    syncer.sourceLocale,
    withMap,
    adapters,
  );
  return { code: result.code, map: result.map };
}
