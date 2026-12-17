import { REACT_EXAMPLE_STYLES } from "./react-styles";
import { buildTsConfigJson, REACT_EXAMPLE_INBOX_TSX, REACT_EXAMPLE_MAIN_TSX } from "./react-templates";
import {
  buildCatalogFiles,
  buildHtmlDocument,
  buildI18nConfig,
  EXAMPLE_LOCALES,
  previewPathFor,
  VIRTUAL_TYPES_DTS,
} from "./shared";
import type { GeneratedExample } from "./types";

const PREACT_MAIN_TSX = `import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { getLocale, getVersion, locales, setLocale, subscribe, t } from "virtual:i18n-works";

import { Inbox } from "./Inbox";
import "./styles.css";

const LOCALE_LABELS: Record<string, string> = {
  de: "Deutsch",
  en: "English",
  es: "Español",
  fr: "Français",
};

function App() {
  const [, setVersion] = useState(getVersion());
  useEffect(() => subscribe(() => setVersion(getVersion())), []);
  const activeLocale = getLocale();
  const [name, setName] = useState("Ada");
  const [count, setCount] = useState(3);
  const [saved, setSaved] = useState(false);

  return (
    <main className="shell">
      <header className="header">
        <div>
          <p className="eyebrow">{t("Preact + Vite live example")}</p>
          <h1>{t("Inbox")}</h1>
        </div>
        <div className="locales" role="group" aria-label={t("Language")}>
          {locales.map((code) => (
            <button
              key={code}
              type="button"
              className={code === activeLocale ? "pill active" : "pill"}
              aria-pressed={code === activeLocale}
              onClick={() => void setLocale(code)}
            >
              <span>{code.toUpperCase()}</span>
              <small>{LOCALE_LABELS[code] ?? code}</small>
            </button>
          ))}
        </div>
      </header>

      <Inbox name={name || "Ada"} count={count} />

      <div className="controls">
        <label className="field">
          <span>{t("Name")}</span>
          <input
            type="text"
            value={name}
            onInput={(event) => {
              setName((event.target as HTMLInputElement).value);
              setSaved(false);
            }}
          />
        </label>

        <div className="field">
          <span>{t("Count")}</span>
          <div className="stepper">
            <button type="button" onClick={() => { setCount((v) => Math.max(0, v - 1)); setSaved(false); }}>-</button>
            <output>{count}</output>
            <button type="button" onClick={() => { setCount((v) => v + 1); setSaved(false); }}>+</button>
          </div>
        </div>

        <button type="button" className="save-btn" onClick={() => setSaved(true)}>
          {saved ? t("Saved") : t("Save")}
        </button>
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");
render(<App />, root);
`;

const PREACT_TSCONFIG = `${JSON.stringify(
  {
    compilerOptions: {
      jsx: "react-jsx",
      jsxImportSource: "preact",
      module: "ESNext",
      moduleResolution: "Bundler",
      noEmit: true,
      skipLibCheck: true,
      strict: true,
      target: "ES2022",
    },
    include: ["src", "vite.config.ts"],
  },
  null,
  2,
)}\n`;

function buildVitePluginConfig(importLine: string, pluginsExpr: string): string {
  return `${importLine}
import i18nWorks from "i18n-works/vite";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  plugins: [${pluginsExpr}],
});
`;
}

function buildReactPkg(version: string): string {
  return `${JSON.stringify(
    {
      dependencies: { "i18n-works": `^${version}`, react: "^19.3.1", "react-dom": "^19.3.1" },
      devDependencies: {
        "@types/react": "^19.3.3",
        "@types/react-dom": "^19.3.0",
        "@vitejs/plugin-react": "^6.3.1",
        typescript: "^5.9.3",
        vite: "^8.4.2",
      },
      name: "i18n-works-react-preview",
      private: true,
      scripts: { build: "vite build", dev: "vite" },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  )}\n`;
}

export async function generateReactExample(version: string): Promise<GeneratedExample> {
  const catalogs = await buildCatalogFiles({
    "src/Inbox.tsx": REACT_EXAMPLE_INBOX_TSX,
    "src/main.tsx": REACT_EXAMPLE_MAIN_TSX,
  });
  return {
    buildCommand: "npm run build",
    description: "Generated React + Vite example running i18n-works with live runtime locale switching.",
    entryFile: "src/Inbox.tsx",
    exampleDir: "framework-react",
    files: {
      ...catalogs,
      "i18n-works.config.js": buildI18nConfig(),
      "index.html": buildHtmlDocument("i18n-works React preview", "/src/main.tsx"),
      "package.json": buildReactPkg(version),
      "src/i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "src/Inbox.tsx": REACT_EXAMPLE_INBOX_TSX,
      "src/main.tsx": REACT_EXAMPLE_MAIN_TSX,
      "src/styles.css": REACT_EXAMPLE_STYLES,
      "tsconfig.json": buildTsConfigJson(),
      "vite.config.ts": buildVitePluginConfig('import react from "@vitejs/plugin-react";', "i18nWorks(), react()"),
    },
    key: "react",
    locales: EXAMPLE_LOCALES,
    outDir: "dist",
    previewPath: previewPathFor("react"),
    sourceFiles: [
      "src/Inbox.tsx",
      "src/main.tsx",
      "vite.config.ts",
      "i18n-works.config.js",
      ".i18n-works/locales/de.json",
    ],
    title: "i18n-works — React + Vite live example",
    version,
  };
}

export async function generatePreactExample(version: string): Promise<GeneratedExample> {
  const catalogs = await buildCatalogFiles({
    "src/Inbox.tsx": REACT_EXAMPLE_INBOX_TSX,
    "src/main.tsx": PREACT_MAIN_TSX,
  });
  const pkg = JSON.stringify(
    {
      dependencies: { "i18n-works": `^${version}`, preact: "11.3.0" },
      devDependencies: { "@preact/preset-vite": "2.10.6", typescript: "^5.9.3", vite: "8.4.2" },
      name: "i18n-works-preact-preview",
      private: true,
      scripts: { build: "vite build", dev: "vite" },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  );
  return {
    buildCommand: "npm run build",
    description: "Generated Preact + Vite example running i18n-works with live runtime locale switching.",
    entryFile: "src/Inbox.tsx",
    exampleDir: "framework-preact",
    files: {
      ...catalogs,
      "i18n-works.config.js": buildI18nConfig(),
      "index.html": buildHtmlDocument("i18n-works Preact preview", "/src/main.tsx"),
      "package.json": `${pkg}\n`,
      "src/i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "src/Inbox.tsx": REACT_EXAMPLE_INBOX_TSX,
      "src/main.tsx": PREACT_MAIN_TSX,
      "src/styles.css": REACT_EXAMPLE_STYLES,
      "tsconfig.json": PREACT_TSCONFIG,
      "vite.config.ts": buildVitePluginConfig('import preact from "@preact/preset-vite";', "i18nWorks(), preact()"),
    },
    key: "preact",
    locales: EXAMPLE_LOCALES,
    outDir: "dist",
    previewPath: previewPathFor("preact"),
    sourceFiles: [
      "src/Inbox.tsx",
      "src/main.tsx",
      "vite.config.ts",
      "i18n-works.config.js",
      ".i18n-works/locales/de.json",
    ],
    title: "i18n-works — Preact + Vite live example",
    version,
  };
}
