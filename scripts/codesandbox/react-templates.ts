export const REACT_EXAMPLE_SETUP_SH = `#!/usr/bin/env bash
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

export const REACT_EXAMPLE_VITE_CONFIG = `import react from "@vitejs/plugin-react";
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), react()],
  server: {
    allowedHosts: [".csb.app", ".codesandbox.io", "localhost", "127.0.0.1"],
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
  },
});
`;

export const REACT_EXAMPLE_I18N_CONFIG = `export default {
  delivery: "runtime",
  failOnMissingProvider: false,
  locales: ["en", "de", "fr", "es"],
  sourceLocale: "en",
};
`;

export const REACT_EXAMPLE_INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>i18n-works React preview</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;

export const REACT_EXAMPLE_VIRTUAL_TYPES = `declare module "virtual:i18n-works" {
  export const locales: string[];
  export function getLocale(): string;
  export function getVersion(): number;
  export function setLocale(locale: string): Promise<void>;
  export function subscribe(listener: (locale: string) => void): () => void;
  export function t(source: string, values?: Record<string, unknown>): string;
  export function tt(source: string, values?: Record<string, unknown>, hint?: string): string;
}
`;

export const REACT_EXAMPLE_INBOX_TSX = `import { t, tt } from "virtual:i18n-works";

export function Inbox({ name, count }: { name: string; count: number }) {
  return (
    <section className="inbox" aria-label={t("Inbox")}>
      <p className="greeting">{t("Hello {name}", { name })}</p>
      <p className="files">{tt("{count} files", { count })}</p>
    </section>
  );
}
`;

export const REACT_EXAMPLE_MAIN_TSX = `import { StrictMode, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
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
  useSyncExternalStore(subscribe, getVersion, getVersion);
  const activeLocale = getLocale();
  const [name, setName] = useState("Ada");
  const [count, setCount] = useState(3);
  const [saved, setSaved] = useState(false);

  return (
    <main className="shell">
      <header className="header">
        <div>
          <p className="eyebrow">{t("React + Vite live example")}</p>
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
            onChange={(event) => {
              setName(event.target.value);
              setSaved(false);
            }}
          />
        </label>

        <div className="field">
          <span>{t("Count")}</span>
          <div className="stepper">
            <button
              type="button"
              onClick={() => {
                setCount((value) => Math.max(0, value - 1));
                setSaved(false);
              }}
            >
              -
            </button>
            <output>{count}</output>
            <button
              type="button"
              onClick={() => {
                setCount((value) => value + 1);
                setSaved(false);
              }}
            >
              +
            </button>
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
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;

export function buildReactPackageJson(version: string): string {
  return `${JSON.stringify(
    {
      dependencies: {
        "i18n-works": `^${version}`,
        react: "^19.3.1",
        "react-dom": "^19.3.1",
      },
      devDependencies: {
        "@types/react": "^19.3.3",
        "@types/react-dom": "^19.3.0",
        "@vitejs/plugin-react": "^6.3.1",
        typescript: "^5.9.3",
        vite: "^8.4.2",
      },
      name: "i18n-works-react-preview",
      private: true,
      scripts: {
        build: "vite build",
        dev: "vite",
        preview: "vite preview --host 0.0.0.0 --port 5173 --strictPort",
      },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  )}\n`;
}

export function buildTasksJson(): string {
  return `${JSON.stringify(
    {
      setupTasks: [
        {
          command: "bash .codesandbox/setup.sh",
          name: "Install Node 22 and Dependencies",
        },
      ],
      tasks: {
        dev: {
          command: "npm run dev",
          name: "Start Vite Dev Server",
          preview: {
            port: 5173,
          },
          runAtStart: true,
        },
      },
    },
    null,
    2,
  )}\n`;
}

export function buildTsConfigJson(): string {
  return `${JSON.stringify(
    {
      compilerOptions: {
        esModuleInterop: true,
        jsx: "react-jsx",
        module: "ESNext",
        moduleResolution: "Bundler",
        noEmit: true,
        skipLibCheck: true,
        strict: true,
        target: "ES2022",
        types: ["vite/client"],
      },
      include: ["src", "vite.config.ts"],
    },
    null,
    2,
  )}\n`;
}
