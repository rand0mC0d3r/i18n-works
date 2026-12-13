import { extractMessages } from "@i18n-works/compiler";
import { buildCatalogs } from "@i18n-works/core";
import type { Catalog, Registry, TranslationProvider } from "@i18n-works/core";

import { REACT_EXAMPLE_STYLES } from "./react-styles";
import {
  buildReactPackageJson,
  buildTasksJson,
  buildTsConfigJson,
  REACT_EXAMPLE_I18N_CONFIG,
  REACT_EXAMPLE_INBOX_TSX,
  REACT_EXAMPLE_INDEX_HTML,
  REACT_EXAMPLE_MAIN_TSX,
  REACT_EXAMPLE_SETUP_SH,
  REACT_EXAMPLE_VIRTUAL_TYPES,
  REACT_EXAMPLE_VITE_CONFIG,
} from "./react-templates";

export interface GeneratedExample {
  files: Record<string, string>;
  locales: readonly string[];
  version: string;
}

const EXAMPLE_LOCALES = ["en", "de", "fr", "es"] as const;

const TRANSLATIONS: Partial<Record<string, Partial<Record<string, string>>>> = {
  de: {
    Count: "Anzahl",
    "Hello {name}": "Hallo {name}",
    Inbox: "Posteingang",
    Language: "Sprache",
    Name: "Name",
    "React + Vite live example": "React + Vite Live-Beispiel",
    Save: "Speichern",
    Saved: "Gespeichert",
    "{count} files": "{count, plural, =0 {Keine Dateien} one {# Datei} other {# Dateien}}",
  },
  es: {
    Count: "Cantidad",
    "Hello {name}": "Hola {name}",
    Inbox: "Bandeja de entrada",
    Language: "Idioma",
    Name: "Nombre",
    "React + Vite live example": "Ejemplo en vivo de React + Vite",
    Save: "Guardar",
    Saved: "Guardado",
    "{count} files": "{count, plural, =0 {Sin archivos} one {# archivo} other {# archivos}}",
  },
  fr: {
    Count: "Nombre",
    "Hello {name}": "Bonjour {name}",
    Inbox: "Boîte de réception",
    Language: "Langue",
    Name: "Nom",
    "React + Vite live example": "Exemple en direct React + Vite",
    Save: "Enregistrer",
    Saved: "Enregistré",
    "{count} files": "{count, plural, =0 {Aucun fichier} one {# fichier} other {# fichiers}}",
  },
};

function createStaticProvider(): TranslationProvider {
  return {
    translate(input): Promise<Catalog> {
      const table = TRANSLATIONS[input.targetLocale];
      if (table === undefined) {
        throw new Error(`Missing example translations for locale "${input.targetLocale}".`);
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

function assembleFiles(version: string, built: Awaited<ReturnType<typeof buildCatalogs>>): Record<string, string> {
  const files: Record<string, string> = {
    ".codesandbox/setup.sh": REACT_EXAMPLE_SETUP_SH,
    ".codesandbox/tasks.json": buildTasksJson(),
    ".i18n-works/locales/en.json": `${JSON.stringify(built.sourceFile, null, 2)}\n`,
    ".i18n-works/registry.json": `${JSON.stringify(built.registry, null, 2)}\n`,
    "i18n-works.config.js": REACT_EXAMPLE_I18N_CONFIG,
    "index.html": REACT_EXAMPLE_INDEX_HTML,
    "package.json": buildReactPackageJson(version),
    "src/i18n-works-virtual.d.ts": REACT_EXAMPLE_VIRTUAL_TYPES,
    "src/Inbox.tsx": REACT_EXAMPLE_INBOX_TSX,
    "src/main.tsx": REACT_EXAMPLE_MAIN_TSX,
    "src/styles.css": REACT_EXAMPLE_STYLES,
    "tsconfig.json": buildTsConfigJson(),
    "vite.config.ts": REACT_EXAMPLE_VITE_CONFIG,
  };
  for (const [locale, outcome] of built.locales) {
    if (locale !== "en") {
      files[`.i18n-works/locales/${locale}.json`] = `${JSON.stringify(outcome.file, null, 2)}\n`;
    }
  }
  return files;
}

/**
 * Generates a self-contained React + Vite + i18n-works example project with pre-built `.i18n-works/` catalogues so it
 * boots in CodeSandbox without requiring AI provider keys.
 */
export async function generateReactExample(version: string): Promise<GeneratedExample> {
  const extractedFiles = [
    { file: "src/Inbox.tsx", messages: extractMessages(REACT_EXAMPLE_INBOX_TSX, "src/Inbox.tsx") },
    { file: "src/main.tsx", messages: extractMessages(REACT_EXAMPLE_MAIN_TSX, "src/main.tsx") },
  ];
  const emptyRegistry: Registry = { costs: {}, entries: {}, version: 1 };
  const built = await buildCatalogs({
    costs: false,
    debug: false,
    files: extractedFiles,
    localeConcurrency: 4,
    locales: [...EXAMPLE_LOCALES],
    orphanRetentionMinutes: 0,
    previous: new Map(),
    provider: createStaticProvider(),
    registry: emptyRegistry,
    sourceLocale: "en",
  });
  if (built.failures.size > 0) {
    throw new Error(`Failed to generate example catalogues for: ${[...built.failures.keys()].join(", ")}`);
  }
  return {
    files: assembleFiles(version, built),
    locales: EXAMPLE_LOCALES,
    version,
  };
}
