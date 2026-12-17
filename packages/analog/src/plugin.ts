import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { FORMAT_MODULE, RUNTIME_MODULE, transformSource } from "@i18n-works/compiler";
import { hashContent, pluginMessage } from "@i18n-works/core";
import {
  activate,
  applyConfig,
  configureDevServer,
  createSession,
  hotUpdate,
  loadRuntime,
  reporterFor,
  RUNTIME_MODULE_ID,
  watchedFiles,
} from "@i18n-works/unplugin";
import type { OptionsLoader, PluginSession } from "@i18n-works/unplugin";
import type { Plugin } from "vite";

import { analogAdapter, findExternalTemplates } from "./adapter.js";
import { extractCompiledMessages, remapResolvedMessages } from "./compiled.js";

type TransformOutput = ReturnType<typeof transformSource>;

const runtimeModulePath = fileURLToPath(import.meta.resolve("@i18n-works/runtime"));

async function collectTemplateOwners(session: PluginSession): Promise<Map<string, Set<string>>> {
  const owners = new Map<string, Set<string>>();
  for (const file of session.syncer.state.fileMessages.keys()) {
    let source: string;
    try {
      source = await readFile(file, "utf8");
    } catch {
      continue;
    }
    for (const templatePath of findExternalTemplates(source, file)) {
      const set = owners.get(templatePath) ?? new Set<string>();
      set.add(file);
      owners.set(templatePath, set);
    }
  }
  return owners;
}

async function ensureFreshIndex(
  session: PluginSession,
  file: string,
  warn: (message: string) => void,
): Promise<boolean> {
  const { syncer } = session;
  let diskSource: string;
  try {
    diskSource = await readFile(file, "utf8");
  } catch {
    return true;
  }
  const diskHash = hashContent(diskSource);
  if (diskHash !== syncer.state.hashOf(file)) {
    await syncer.runSync(session.report, file);
  }
  if (diskHash !== syncer.state.hashOf(file)) {
    if (!syncer.state.warnedFiles.has(file)) {
      syncer.state.warnedFiles.add(file);
      warn(pluginMessage(`${file} changed while it was being indexed; its messages are left untranslated.`));
    }
    return false;
  }
  return true;
}

async function transformCompiledFile(
  session: PluginSession,
  code: string,
  id: string,
  warn: (message: string) => void,
): Promise<null | TransformOutput> {
  const { syncer } = session;
  const [file] = id.split("?");
  if (!syncer.state.fileMessages.has(file) || !code.includes(RUNTIME_MODULE)) return null;
  if (!(await ensureFreshIndex(session, file, warn))) return null;

  const indexed = syncer.state.fileMessages.get(file);
  if (!indexed || indexed.length === 0) return null;

  const compiled = extractCompiledMessages(code, file);
  if (compiled.length === 0) return null;
  const remapped = remapResolvedMessages(compiled, indexed);
  if (remapped.length === 0) return null;

  const locale = syncer.isServing() ? syncer.sourceLocale : syncer.selectedLocale();
  const withMap = syncer.isServing() || session.sourcemap;
  const result = transformSource(
    code,
    file,
    remapped,
    locale,
    syncer.state.catalogs.get(locale) ?? {},
    syncer.delivery === "runtime",
    syncer.sourceLocale,
    withMap,
  );
  return { code: result.code, map: result.map };
}

interface TemplateState {
  owners: Map<string, Set<string>>;
}

async function handleAnalogHotUpdate(
  session: PluginSession,
  templates: TemplateState,
  file: string,
): Promise<[] | undefined> {
  const owners = templates.owners.get(file);
  if (owners !== undefined && owners.size > 0) {
    for (const owner of owners) {
      session.syncer.state.extractions.delete(owner);
      await hotUpdate(session, owner);
    }
    return undefined;
  }
  const result = await hotUpdate(session, file);
  if (session.syncer.state.fileMessages.has(file)) {
    templates.owners = await collectTemplateOwners(session);
  }
  return result;
}

/**
 * Builds the AnalogJS Vite plugin using the given options loader. Runs its transform hook after
 * `@analogjs/vite-plugin-angular` emits compiled JavaScript so Angular's program-from-disk compilation does not discard
 * the i18n-works rewrite.
 */
export function createAnalogPlugin(loadOptions: OptionsLoader): Plugin {
  const session = createSession([analogAdapter]);
  const templates: TemplateState = { owners: new Map<string, Set<string>>() };

  return {
    async buildStart(): Promise<void> {
      try {
        await session.syncer.runSync({
          error: (message) => this.error(message),
          info: (message) => this.info(message),
          warn: (message) => this.warn(message),
        });
        templates.owners = await collectTemplateOwners(session);
      } finally {
        for (const file of watchedFiles(session)) this.addWatchFile(file);
        for (const templateFile of templates.owners.keys()) this.addWatchFile(templateFile);
      }
    },
    closeBundle: (): void => clearTimeout(session.watchTimer),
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
    configureServer: (devServer): void => configureDevServer(session, devServer),
    handleHotUpdate: ({ file }): Promise<[] | undefined> => handleAnalogHotUpdate(session, templates, file),
    load: (id): string | undefined => loadRuntime(session, id),
    name: "i18n-works-analog",
    resolveId(id): string | undefined {
      if (id === RUNTIME_MODULE || id === RUNTIME_MODULE_ID) return RUNTIME_MODULE_ID;
      if (id === FORMAT_MODULE) return runtimeModulePath;
      return undefined;
    },
    transform: {
      async handler(code, id): Promise<null | TransformOutput> {
        for (const file of watchedFiles(session)) this.addWatchFile(file);
        return transformCompiledFile(session, code, id, (message) => {
          this.warn(message);
        });
      },
      // Runs after @analogjs/vite-plugin-angular emits JS so Angular does not overwrite the transform.
      order: "post",
    },
  };
}
