import { REACT_EXAMPLE_STYLES } from "./react-styles";
import {
  ALLOWED_HOSTS_SNIPPET,
  buildCatalogFiles,
  buildHtmlDocument,
  buildI18nConfig,
  buildTasksJson,
  EXAMPLE_LOCALES,
  NODE22_SETUP_SH,
  VIRTUAL_TYPES_DTS,
} from "./shared";
import type { GeneratedExample } from "./types";

const SOLID_INBOX_TSX = `import { t, tt } from "virtual:i18n-works";

export function Inbox(props: { count: number; name: string; version: number }) {
  return (
    <section class="inbox" data-version={props.version} aria-label={t("Inbox")}>
      <p class="greeting">{(props.version, t("Hello {name}", { name: props.name }))}</p>
      <p class="files">{(props.version, tt("{count} files", { count: props.count }))}</p>
    </section>
  );
}
`;

const SOLID_MAIN_TSX = `import { For, createSignal, onCleanup } from "solid-js";
import { render } from "solid-js/web";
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
  const [version, setVersion] = createSignal(getVersion());
  onCleanup(subscribe(() => setVersion(getVersion())));
  const [name, setName] = createSignal("Ada");
  const [count, setCount] = createSignal(3);
  const [saved, setSaved] = createSignal(false);
  const activeLocale = () => (version(), getLocale());

  return (
    <main class="shell">
      <header class="header">
        <div>
          <p class="eyebrow">{(version(), t("Solid + Vite live example"))}</p>
          <h1>{(version(), t("Inbox"))}</h1>
        </div>
        <div class="locales" role="group" aria-label={(version(), t("Language"))}>
          <For each={locales}>
            {(code) => (
              <button
                type="button"
                class={code === activeLocale() ? "pill active" : "pill"}
                aria-pressed={code === activeLocale()}
                onClick={() => void setLocale(code)}
              >
                <span>{code.toUpperCase()}</span>
                <small>{LOCALE_LABELS[code] ?? code}</small>
              </button>
            )}
          </For>
        </div>
      </header>

      <Inbox name={name() || "Ada"} count={count()} version={version()} />

      <div class="controls">
        <label class="field">
          <span>{(version(), t("Name"))}</span>
          <input
            type="text"
            value={name()}
            onInput={(event) => {
              setName(event.currentTarget.value);
              setSaved(false);
            }}
          />
        </label>

        <div class="field">
          <span>{(version(), t("Count"))}</span>
          <div class="stepper">
            <button type="button" onClick={() => { setCount((v) => Math.max(0, v - 1)); setSaved(false); }}>-</button>
            <output>{count()}</output>
            <button type="button" onClick={() => { setCount((v) => v + 1); setSaved(false); }}>+</button>
          </div>
        </div>

        <button type="button" class="save-btn" onClick={() => setSaved(true)}>
          {saved() ? (version(), t("Saved")) : (version(), t("Save"))}
        </button>
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");
render(() => <App />, root);
`;

const SOLID_TSCONFIG = `${JSON.stringify(
  {
    compilerOptions: {
      jsx: "preserve",
      jsxImportSource: "solid-js",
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

const SOLID_VITE_CONFIG = `import i18nWorks from "i18n-works";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
  plugins: [i18nWorks(), solid()],
  server: {
    allowedHosts: ${ALLOWED_HOSTS_SNIPPET},
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
  },
});
`;

export async function generateSolidExample(version: string): Promise<GeneratedExample> {
  const catalogs = await buildCatalogFiles({ "src/Inbox.tsx": SOLID_INBOX_TSX, "src/main.tsx": SOLID_MAIN_TSX });
  const pkg = JSON.stringify(
    {
      dependencies: { "i18n-works": `^${version}`, "solid-js": "1.9.20" },
      devDependencies: { typescript: "^5.9.3", vite: "8.4.2", "vite-plugin-solid": "2.11.17" },
      name: "i18n-works-solid-preview",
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
    description: "Generated Solid + Vite example running i18n-works with live runtime locale switching.",
    devCommand: "npm run dev",
    entryFile: "/src/Inbox.tsx",
    files: {
      ".codesandbox/setup.sh": NODE22_SETUP_SH,
      ".codesandbox/tasks.json": buildTasksJson({ devCommand: "npm run dev", port: 5173 }),
      ...catalogs,
      "i18n-works.config.js": buildI18nConfig(),
      "index.html": buildHtmlDocument("i18n-works Solid preview", "/src/main.tsx"),
      "package.json": `${pkg}\n`,
      "src/i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "src/Inbox.tsx": SOLID_INBOX_TSX,
      "src/main.tsx": SOLID_MAIN_TSX,
      "src/styles.css": REACT_EXAMPLE_STYLES,
      "tsconfig.json": SOLID_TSCONFIG,
      "vite.config.ts": SOLID_VITE_CONFIG,
    },
    key: "solid",
    locales: EXAMPLE_LOCALES,
    port: 5173,
    setupCommand: "bash .codesandbox/setup.sh",
    tags: ["docs", "i18n-works", "solid", "vite"],
    title: "i18n-works — Solid + Vite live example",
    version,
  };
}
