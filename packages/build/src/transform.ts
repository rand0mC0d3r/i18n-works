import path from "node:path";

import { extractMessages, transformSource } from "@i18n-works/compiler";
import { hashContent, pluginMessage } from "@i18n-works/core";
import type { ResolvedMessage } from "@i18n-works/core";

import type { PluginSession } from "./session.js";

export type TransformOutput = ReturnType<typeof transformSource>;

/**
 * Astro compiles `.astro` files into JavaScript in its `load()` hook before Vite runs `transform()`, so `code` does not
 * match the raw `.astro` source hash on disk. Re-extract `t()` calls from the compiled JS and pair them by fingerprint
 * with the already-resolved messages for `file`.
 */
function remapCompiledAstroMessages(
  code: string,
  file: string,
  resolved: ResolvedMessage[],
): ResolvedMessage[] | undefined {
  const byFingerprint = new Map<string, ResolvedMessage[]>();
  for (const message of resolved) {
    const queue = byFingerprint.get(message.fingerprint);
    if (queue) queue.push(message);
    else byFingerprint.set(message.fingerprint, [message]);
  }
  const remapped: ResolvedMessage[] = [];
  for (const compiled of extractMessages(code, `${file}.mjs`)) {
    const match = byFingerprint.get(compiled.fingerprint)?.shift();
    if (!match) return undefined;
    remapped.push({ ...match, end: compiled.end, start: compiled.start, valuesStart: compiled.valuesStart });
  }
  return remapped;
}

export async function transformFile(
  session: PluginSession,
  code: string,
  id: string,
  warn: (message: string) => void,
): Promise<null | TransformOutput> {
  const { syncer } = session;
  const [rawFile] = id.split("?");
  const file = path.resolve(rawFile);
  if (!syncer.state.fileMessages.has(file)) return null;
  // Hashed once: the same hash decides whether the index is stale and whether the messages still fit this code.
  const codeHash = hashContent(code);
  if (codeHash !== syncer.state.hashOf(file)) {
    // The file changed after it was indexed, e.g. the watcher has not fired yet; re-index once.
    await syncer.runSync(session.report, file);
  }
  const messages = syncer.state.fileMessages.get(file);
  const compiledAstro =
    (file.endsWith(".astro") || file.endsWith(".mdx")) &&
    messages !== undefined &&
    codeHash !== syncer.state.hashOf(file);
  const activeMessages = compiledAstro ? remapCompiledAstroMessages(code, file, messages) : messages;
  if (!activeMessages || (!compiledAstro && codeHash !== syncer.state.hashOf(file))) {
    if (!syncer.state.warnedFiles.has(file)) {
      syncer.state.warnedFiles.add(file);
      warn(pluginMessage(`${file} changed while it was being indexed; its messages are left untranslated.`));
    }
    return null;
  }
  // A module with no messages comes out unchanged, so there is nothing to transform.
  if (activeMessages.length === 0) return null;
  const locale = syncer.isServing() ? syncer.sourceLocale : syncer.selectedLocale();
  // The dev server always uses source maps; a build only needs them when Vite writes sourcemaps.
  const withMap = syncer.isServing() || session.sourcemap;
  const targetFile = compiledAstro ? `${file}.mjs` : file;
  const adapters = compiledAstro ? [] : await syncer.adaptersFor(file);
  const result = transformSource(
    code,
    targetFile,
    activeMessages,
    locale,
    syncer.state.catalogs.get(locale) ?? {},
    syncer.delivery === "runtime",
    syncer.sourceLocale,
    withMap,
    adapters,
  );
  return { code: result.code, map: result.map };
}
