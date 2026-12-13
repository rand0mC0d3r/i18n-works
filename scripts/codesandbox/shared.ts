import { extractMessages } from "@i18n-works/compiler";
import type { SourceAdapter } from "@i18n-works/compiler";
import { buildCatalogs } from "@i18n-works/core";
import type { Catalog, Registry, TranslationProvider } from "@i18n-works/core";

export const EXAMPLE_LOCALES = ["en", "de", "fr", "es"] as const;

export const ALLOWED_HOSTS_SNIPPET = `[".csb.app", ".codesandbox.io", "localhost", "127.0.0.1"]`;

const TRANSLATIONS: Partial<Record<string, Partial<Record<string, string>>>> = {
  de: {
    "AnalogJS + Vite live example": "AnalogJS + Vite Live-Beispiel",
    "Astro + Vite live example": "Astro + Vite Live-Beispiel",
    "Bun.build live example": "Bun.build Live-Beispiel",
    Count: "Anzahl",
    "esbuild live example": "esbuild Live-Beispiel",
    "Hello {name}": "Hallo {name}",
    Inbox: "Posteingang",
    Language: "Sprache",
    Name: "Name",
    "Next.js + webpack live example": "Next.js + webpack Live-Beispiel",
    "Plain TypeScript + Vite live example": "TypeScript + Vite Live-Beispiel",
    "Preact + Vite live example": "Preact + Vite Live-Beispiel",
    "React + Vite live example": "React + Vite Live-Beispiel",
    "React Router 8 + Vite live example": "React Router 8 + Vite Live-Beispiel",
    "Rollup live example": "Rollup Live-Beispiel",
    "rspack live example": "rspack Live-Beispiel",
    Save: "Speichern",
    Saved: "Gespeichert",
    "Solid + Vite live example": "Solid + Vite Live-Beispiel",
    "Svelte + Vite live example": "Svelte + Vite Live-Beispiel",
    "TanStack Start + Vite live example": "TanStack Start + Vite Live-Beispiel",
    "Vite live example": "Vite Live-Beispiel",
    "Vue + Vite live example": "Vue + Vite Live-Beispiel",
    "Web Components + Vite live example": "Web Components + Vite Live-Beispiel",
    "webpack live example": "webpack Live-Beispiel",
    "{count} files": "{count, plural, =0 {Keine Dateien} one {# Datei} other {# Dateien}}",
  },
  es: {
    "AnalogJS + Vite live example": "Ejemplo en vivo de AnalogJS + Vite",
    "Astro + Vite live example": "Ejemplo en vivo de Astro + Vite",
    "Bun.build live example": "Ejemplo en vivo de Bun.build",
    Count: "Cantidad",
    "esbuild live example": "Ejemplo en vivo de esbuild",
    "Hello {name}": "Hola {name}",
    Inbox: "Bandeja de entrada",
    Language: "Idioma",
    Name: "Nombre",
    "Next.js + webpack live example": "Ejemplo en vivo de Next.js + webpack",
    "Plain TypeScript + Vite live example": "Ejemplo en vivo de TypeScript + Vite",
    "Preact + Vite live example": "Ejemplo en vivo de Preact + Vite",
    "React + Vite live example": "Ejemplo en vivo de React + Vite",
    "React Router 8 + Vite live example": "Ejemplo en vivo de React Router 8 + Vite",
    "Rollup live example": "Ejemplo en vivo de Rollup",
    "rspack live example": "Ejemplo en vivo de rspack",
    Save: "Guardar",
    Saved: "Guardado",
    "Solid + Vite live example": "Ejemplo en vivo de Solid + Vite",
    "Svelte + Vite live example": "Ejemplo en vivo de Svelte + Vite",
    "TanStack Start + Vite live example": "Ejemplo en vivo de TanStack Start + Vite",
    "Vite live example": "Ejemplo en vivo de Vite",
    "Vue + Vite live example": "Ejemplo en vivo de Vue + Vite",
    "Web Components + Vite live example": "Ejemplo en vivo de Web Components + Vite",
    "webpack live example": "Ejemplo en vivo de webpack",
    "{count} files": "{count, plural, =0 {Sin archivos} one {# archivo} other {# archivos}}",
  },
  fr: {
    "AnalogJS + Vite live example": "Exemple en direct AnalogJS + Vite",
    "Astro + Vite live example": "Exemple en direct Astro + Vite",
    "Bun.build live example": "Exemple en direct Bun.build",
    Count: "Nombre",
    "esbuild live example": "Exemple en direct esbuild",
    "Hello {name}": "Bonjour {name}",
    Inbox: "Boîte de réception",
    Language: "Langue",
    Name: "Nom",
    "Next.js + webpack live example": "Exemple en direct Next.js + webpack",
    "Plain TypeScript + Vite live example": "Exemple en direct TypeScript + Vite",
    "Preact + Vite live example": "Exemple en direct Preact + Vite",
    "React + Vite live example": "Exemple en direct React + Vite",
    "React Router 8 + Vite live example": "Exemple en direct React Router 8 + Vite",
    "Rollup live example": "Exemple en direct Rollup",
    "rspack live example": "Exemple en direct rspack",
    Save: "Enregistrer",
    Saved: "Enregistré",
    "Solid + Vite live example": "Exemple en direct Solid + Vite",
    "Svelte + Vite live example": "Exemple en direct Svelte + Vite",
    "TanStack Start + Vite live example": "Exemple en direct TanStack Start + Vite",
    "Vite live example": "Exemple en direct Vite",
    "Vue + Vite live example": "Exemple en direct Vue + Vite",
    "Web Components + Vite live example": "Exemple en direct Web Components + Vite",
    "webpack live example": "Exemple en direct webpack",
    "{count} files": "{count, plural, =0 {Aucun fichier} one {# fichier} other {# fichiers}}",
  },
};

export const NODE22_SETUP_SH = `#!/usr/bin/env bash
set -e

export NVM_DIR="/home/codespace/nvm"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  . "$NVM_DIR/nvm.sh"
  nvm install 22 >/dev/null
  nvm alias default 22 >/dev/null
  NODE_DIR="$NVM_DIR/versions/node/$(nvm current)"
  if [ -x "$NODE_DIR/bin/node" ]; then
    ln -sfn "$NODE_DIR" "$NVM_DIR/current"
  fi
fi

rm -rf node_modules package-lock.json
npm install --no-audit --no-fund
`;

export const VIRTUAL_TYPES_DTS = `declare module "virtual:i18n-works" {
  export const locales: string[];
  export function getLocale(): string;
  export function getVersion(): number;
  export function setLocale(locale: string): Promise<void>;
  export function subscribe(listener: (locale: string) => void): () => void;
  export function t(source: string, values?: Record<string, unknown>): string;
  export function tt(source: string, values?: Record<string, unknown>, hint?: string): string;
}
`;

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

/** Extracts `t()`/`tt()` calls and builds `.i18n-works/` registry and locale files. */
export async function buildCatalogFiles(
  sources: Record<string, string>,
  adapters: readonly SourceAdapter[] = [],
): Promise<Record<string, string>> {
  const extractedFiles = Object.entries(sources).map(([file, code]) => ({
    file,
    messages: extractMessages(code, file, undefined, adapters),
  }));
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
  const files: Record<string, string> = {
    ".i18n-works/locales/en.json": `${JSON.stringify(built.sourceFile, null, 2)}\n`,
    ".i18n-works/registry.json": `${JSON.stringify(built.registry, null, 2)}\n`,
  };
  for (const [locale, outcome] of built.locales) {
    if (locale !== "en") {
      files[`.i18n-works/locales/${locale}.json`] = `${JSON.stringify(outcome.file, null, 2)}\n`;
    }
  }
  return files;
}

export function buildTasksJson(options: { devCommand: string; port: number; setupCommand?: string }): string {
  return `${JSON.stringify(
    {
      setupTasks: [
        {
          command: options.setupCommand ?? "bash .codesandbox/setup.sh",
          name: "Install Runtime and Dependencies",
        },
      ],
      tasks: {
        dev: {
          command: options.devCommand,
          name: "Start Preview Server",
          preview: {
            port: options.port,
          },
          runAtStart: true,
        },
      },
    },
    null,
    2,
  )}\n`;
}

export function buildI18nConfig(
  options: {
    delivery?: "build" | "runtime";
    include?: string[];
    offlineProvider?: boolean;
  } = {},
): string {
  const delivery = options.delivery ?? "runtime";
  const includeLine = options.include === undefined ? "" : `  include: ${JSON.stringify(options.include)},\n`;
  if (options.offlineProvider === true) {
    return `const TRANSLATIONS = ${JSON.stringify(TRANSLATIONS, null, 2)};

export default {
  delivery: "${delivery}",
  failOnMissingProvider: false,
${includeLine}  locales: ["en", "de", "fr", "es"],
  provider: {
    translate({ messages, targetLocale }) {
      const table = TRANSLATIONS[targetLocale] ?? {};
      const out = {};
      for (const message of messages) {
        out[message.id] = table[message.source] ?? message.source;
      }
      return Promise.resolve(out);
    },
  },
  sourceLocale: "en",
};
`;
  }
  return `export default {
  delivery: "${delivery}",
  failOnMissingProvider: false,
${includeLine}  locales: ["en", "de", "fr", "es"],
  sourceLocale: "en",
};
`;
}

export function buildHtmlDocument(title: string, scriptSrc: string, stylesHref?: string): string {
  const styleTag = stylesHref === undefined ? "" : `    <link rel="stylesheet" href="${stylesHref}" />\n`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
${styleTag}  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="${scriptSrc}"></script>
  </body>
</html>
`;
}
