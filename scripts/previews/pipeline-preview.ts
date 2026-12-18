import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { extractMessages, transformSource } from "@i18n-works/compiler";
import { buildCatalogs } from "@i18n-works/core";
import type {
  Catalog,
  LocaleFile,
  Registry,
  RegistryEntry,
  ResolvedMessage,
  TranslationProvider,
} from "@i18n-works/core";
import { formatAutoPluralMessage, formatMessage } from "@i18n-works/runtime";
import { build } from "esbuild";

export const PIPELINE_LOCALES = ["de", "fr", "es", "ja", "en"] as const;
type PipelineLocale = (typeof PIPELINE_LOCALES)[number];

export const PIPELINE_SOURCE_FILE = "src/Toolbar.tsx";

export const PIPELINE_SOURCE_CODE = `import { t, tt } from "virtual:i18n-works";

export function Toolbar({ count }: { count: number }) {
  return (
    <header>
      <span>{t("Hello {name}", { name: "Ada" })}</span>
      <span>{tt("{count} files", { count })}</span>
      <button title={t("Save the current document")}>
        {t("Save")}
      </button>
    </header>
  );
}`;

export const PIPELINE_TEST_COUNTS = [0, 1, 2, 100] as const;

const PIPELINE_TRANSLATIONS: Record<Exclude<PipelineLocale, "en">, Record<string, string>> = {
  de: {
    "Hello {name}": "Hallo {name}",
    Save: "Speichern",
    "Save the current document": "Dokument speichern",
    "{count} files": "{count, plural, =0 {Keine Dateien} one {# Datei} other {# Dateien}}",
  },
  es: {
    "Hello {name}": "Hola {name}",
    Save: "Guardar",
    "Save the current document": "Guardar el documento actual",
    "{count} files": "{count, plural, =0 {Sin archivos} one {# archivo} other {# archivos}}",
  },
  fr: {
    "Hello {name}": "Bonjour {name}",
    Save: "Enregistrer",
    "Save the current document": "Enregistrer le document actuel",
    "{count} files": "{count, plural, =0 {Aucun fichier} one {# fichier} other {# fichiers}}",
  },
  ja: {
    "Hello {name}": "こんにちは、{name}",
    Save: "保存",
    "Save the current document": "現在のドキュメントを保存",
    "{count} files": "{count, plural, other {# 件のファイル}}",
  },
};

interface PipelineLocalePreview {
  build: {
    js: string;
    tsx: string;
  };
  catalogJson: string;
  catalogPath: string;
  rendered: {
    filesPluralTemplate: string;
    filesSamples: Record<string, string>;
    greeting: string;
    save: string;
    tooltip: string;
  };
  runtime: {
    js: string;
    tsx: string;
  };
}

export interface PipelinePreviewData {
  locales: Record<PipelineLocale, PipelineLocalePreview>;
  sourceCode: string;
  sourceFile: string;
}

const FIXED_TIMESTAMP = "2026-01-01T00:00:00.000Z";

function deterministicId(file: string, start: number, fingerprint: string): string {
  const digest = createHash("sha256").update(`${file}:${start}:${fingerprint}`).digest("hex").slice(0, 16);
  return `msg_${digest}`;
}

function seedRegistry(extracted: ReturnType<typeof extractMessages>): Registry {
  const entries: Record<string, RegistryEntry> = {};
  for (const msg of extracted) {
    const id = deterministicId(msg.file, msg.start, msg.fingerprint);
    entries[id] = {
      autoPlural: msg.autoPlural,
      component: msg.component,
      fingerprint: msg.fingerprint,
      firstSeen: FIXED_TIMESTAMP,
      hint: msg.hint,
      id,
      lastSeen: FIXED_TIMESTAMP,
      location: `${msg.file}:${msg.start}`,
      source: msg.source,
      status: "active",
    };
  }
  return { costs: {}, entries, version: 1 };
}

function createFixtureProvider(): TranslationProvider {
  const tables: Partial<Record<string, Partial<Record<string, string>>>> = PIPELINE_TRANSLATIONS;
  return {
    translate(input): Promise<Catalog> {
      const table = tables[input.targetLocale];
      if (table === undefined) {
        throw new Error(`Missing pipeline preview translations for locale "${input.targetLocale}".`);
      }
      const catalog: Catalog = {};
      for (const message of input.messages) {
        const translated = table[message.source];
        if (translated === undefined) {
          throw new Error(`Missing "${input.targetLocale}" translation for "${message.source}".`);
        }
        catalog[message.id] = translated;
      }
      return Promise.resolve(catalog);
    },
  };
}

async function compileTsxToJs(tsxCode: string): Promise<string> {
  const virtualEntry = path.resolve(PIPELINE_SOURCE_FILE);
  const result = await build({
    bundle: true,
    charset: "utf8",
    entryPoints: [virtualEntry],
    format: "esm",
    jsx: "automatic",
    logLevel: "silent",
    plugins: [
      {
        name: "pipeline-preview-virtual",
        setup(pluginBuild): void {
          pluginBuild.onResolve({ filter: /.*/ }, (args) => {
            if (args.path === virtualEntry) {
              return { namespace: "pipeline-entry", path: args.path };
            }
            return { external: true, path: args.path, sideEffects: false };
          });
          pluginBuild.onLoad({ filter: /.*/, namespace: "pipeline-entry" }, () => ({
            contents: tsxCode,
            loader: "tsx",
          }));
        },
      },
    ],
    treeShaking: true,
    write: false,
  });

  const outputFile = result.outputFiles.at(0);
  if (outputFile === undefined) {
    throw new Error("esbuild produced no output for pipeline preview.");
  }
  return outputFile.text.replace(/^\/\/ pipeline-entry:[^\n]*\n/u, "").trimEnd();
}

function findToolbarIds(messages: ResolvedMessage[]): {
  filesId: string;
  greetingId: string;
  saveId: string;
  tooltipId: string;
} {
  const findId = (source: string): string => {
    const found = messages.find((m) => m.source === source);
    if (!found) throw new Error(`Missing extracted message "${source}".`);
    return found.id;
  };
  return {
    filesId: findId("{count} files"),
    greetingId: findId("Hello {name}"),
    saveId: findId("Save"),
    tooltipId: findId("Save the current document"),
  };
}

function buildRenderedPreview(
  locale: PipelineLocale,
  catalog: Catalog,
  ids: ReturnType<typeof findToolbarIds>,
): PipelineLocalePreview["rendered"] {
  const greetingTemplate = locale === "en" ? "Hello {name}" : (catalog[ids.greetingId] ?? "Hello {name}");
  const filesTemplate = locale === "en" ? "{count} files" : (catalog[ids.filesId] ?? "{count} files");
  const tooltip =
    locale === "en" ? "Save the current document" : (catalog[ids.tooltipId] ?? "Save the current document");
  const save = locale === "en" ? "Save" : (catalog[ids.saveId] ?? "Save");

  const filesSamples: Record<string, string> = {};
  for (const count of PIPELINE_TEST_COUNTS) {
    filesSamples[String(count)] =
      locale === "en"
        ? formatAutoPluralMessage(filesTemplate, locale, { count })
        : formatMessage(filesTemplate, locale, { count });
  }

  return {
    filesPluralTemplate:
      locale === "en" ? "{count, plural, =0 {No files} one {# file} other {# files}}" : filesTemplate,
    filesSamples,
    greeting: formatMessage(greetingTemplate, locale, { name: "Ada" }),
    save,
    tooltip,
  };
}

async function buildLocalePreview(
  locale: PipelineLocale,
  localeFile: LocaleFile,
  messages: ResolvedMessage[],
  ids: ReturnType<typeof findToolbarIds>,
): Promise<PipelineLocalePreview> {
  const catalog = localeFile.messages;
  const buildTsx = transformSource(
    PIPELINE_SOURCE_CODE,
    PIPELINE_SOURCE_FILE,
    messages,
    locale,
    catalog,
    false,
    "en",
    false,
  ).code.trimEnd();
  const runtimeTsx = transformSource(
    PIPELINE_SOURCE_CODE,
    PIPELINE_SOURCE_FILE,
    messages,
    locale,
    catalog,
    true,
    "en",
    false,
  ).code.trimEnd();

  const [buildJs, runtimeJs] = await Promise.all([compileTsxToJs(buildTsx), compileTsxToJs(runtimeTsx)]);

  return {
    build: { js: buildJs, tsx: buildTsx },
    catalogJson: JSON.stringify(localeFile, null, 2),
    catalogPath: `.i18n-works/locales/${locale}.json`,
    rendered: buildRenderedPreview(locale, catalog, ids),
    runtime: { js: runtimeJs, tsx: runtimeTsx },
  };
}

export async function generatePipelinePreviewData(): Promise<PipelinePreviewData> {
  const extracted = extractMessages(PIPELINE_SOURCE_CODE, PIPELINE_SOURCE_FILE);
  const built = await buildCatalogs({
    costs: false,
    debug: false,
    files: [{ file: PIPELINE_SOURCE_FILE, messages: extracted }],
    localeConcurrency: 4,
    locales: [...PIPELINE_LOCALES],
    orphanRetentionMinutes: 0,
    previous: new Map(),
    provider: createFixtureProvider(),
    registry: seedRegistry(extracted),
    sourceLocale: "en",
  });

  if (built.failures.size > 0) {
    throw new Error(`Failed to build pipeline preview catalogues: ${[...built.failures.keys()].join(", ")}`);
  }

  const ids = findToolbarIds(built.messages);
  const entries = await Promise.all(
    PIPELINE_LOCALES.map(async (locale): Promise<[PipelineLocale, PipelineLocalePreview]> => {
      const localeFile: LocaleFile =
        locale === "en" ? built.sourceFile : (built.locales.get(locale)?.file ?? { messages: {}, sources: {} });
      return [locale, await buildLocalePreview(locale, localeFile, built.messages, ids)];
    }),
  );

  return {
    locales: Object.fromEntries(entries) as Record<PipelineLocale, PipelineLocalePreview>,
    sourceCode: PIPELINE_SOURCE_CODE,
    sourceFile: PIPELINE_SOURCE_FILE,
  };
}

export function pipelinePreviewJsonPath(): string {
  const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
  return path.join(repoRoot, "documentation/src/data/pipeline-preview.json");
}
