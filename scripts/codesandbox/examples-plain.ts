import { buildDomAppSource } from "./dom-app";
import { REACT_EXAMPLE_STYLES } from "./react-styles";
import { buildTsConfigJson } from "./react-templates";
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

const PLAIN_VITE_CONFIG = `import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks()],
  server: {
    allowedHosts: ${ALLOWED_HOSTS_SNIPPET},
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
  },
});
`;

const TS_SUMMARY = `import { t, tt } from "virtual:i18n-works";

export function greeting(name: string): string {
  return t("Hello {name}", { name });
}

export function fileSummary(count: number): string {
  return tt("{count} files", { count });
}
`;

const WEB_COMPONENT_ELEMENT = `import { subscribe, t, tt } from "virtual:i18n-works";

class InboxElement extends HTMLElement {
  public static observedAttributes = ["count", "name"];
  private unsubscribe?: () => void;

  public connectedCallback(): void {
    this.render();
    this.unsubscribe = subscribe(() => this.render());
  }

  public disconnectedCallback(): void {
    this.unsubscribe?.();
  }

  public attributeChangedCallback(): void {
    this.render();
  }

  private render(): void {
    const name = this.getAttribute("name") || "Ada";
    const count = Number(this.getAttribute("count") ?? 0);
    const section = document.createElement("section");
    section.className = "inbox";
    section.setAttribute("aria-label", t("Inbox"));
    const greeting = document.createElement("p");
    greeting.className = "greeting";
    greeting.textContent = t("Hello {name}", { name });
    const files = document.createElement("p");
    files.className = "files";
    files.textContent = tt("{count} files", { count });
    section.append(greeting, files);
    this.replaceChildren(section);
  }
}

if (!customElements.get("inbox-element")) {
  customElements.define("inbox-element", InboxElement);
}
`;

const WEB_COMPONENTS_MAIN = `import { getLocale, locales, setLocale, subscribe, t } from "virtual:i18n-works";

import "./inbox-element";
import "./styles.css";

const LOCALE_LABELS: Record<string, string> = { de: "Deutsch", en: "English", es: "Español", fr: "Français" };
let count = 3;
let saved = false;

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

const shell = document.createElement("main");
shell.className = "shell";
shell.innerHTML = \`
  <header class="header">
    <div>
      <p class="eyebrow" data-role="eyebrow"></p>
      <h1 data-role="title"></h1>
    </div>
    <div class="locales" role="group" data-role="locales"></div>
  </header>
  <inbox-element name="Ada" count="3"></inbox-element>
  <div class="controls">
    <label class="field">
      <span data-role="name-label"></span>
      <input type="text" value="Ada" data-role="name-input" />
    </label>
    <div class="field">
      <span data-role="count-label"></span>
      <div class="stepper">
        <button type="button" data-role="dec">-</button>
        <output data-role="count">3</output>
        <button type="button" data-role="inc">+</button>
      </div>
    </div>
    <button type="button" class="save-btn" data-role="save"></button>
  </div>
\`;
root.append(shell);

const byRole = <T extends HTMLElement>(role: string): T => shell.querySelector<T>(\`[data-role="\${role}"]\`)!;
const inbox = shell.querySelector("inbox-element")!;

function render(): void {
  const active = getLocale();
  byRole("eyebrow").textContent = t("Web Components + Vite live example");
  byRole("title").textContent = t("Inbox");
  byRole("name-label").textContent = t("Name");
  byRole("count-label").textContent = t("Count");
  byRole("count").textContent = String(count);
  byRole("save").textContent = saved ? t("Saved") : t("Save");

  const group = byRole("locales");
  group.setAttribute("aria-label", t("Language"));
  group.replaceChildren(
    ...locales.map((code) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = code === active ? "pill active" : "pill";
      btn.setAttribute("aria-pressed", String(code === active));
      const upper = document.createElement("span");
      upper.textContent = code.toUpperCase();
      const label = document.createElement("small");
      label.textContent = LOCALE_LABELS[code] ?? code;
      btn.append(upper, label);
      btn.addEventListener("click", () => void setLocale(code));
      return btn;
    }),
  );
}

byRole<HTMLInputElement>("name-input").addEventListener("input", (event) => {
  inbox.setAttribute("name", (event.target as HTMLInputElement).value || "Ada");
  saved = false;
  render();
});
byRole("dec").addEventListener("click", () => {
  count = Math.max(0, count - 1);
  inbox.setAttribute("count", String(count));
  saved = false;
  render();
});
byRole("inc").addEventListener("click", () => {
  count += 1;
  inbox.setAttribute("count", String(count));
  saved = false;
  render();
});
byRole("save").addEventListener("click", () => { saved = true; render(); });
subscribe(render);
render();
`;

function plainVitePkg(name: string, version: string): string {
  return `${JSON.stringify(
    {
      dependencies: { "i18n-works": `^${version}` },
      devDependencies: { typescript: "^5.9.3", vite: "8.4.2" },
      name,
      private: true,
      scripts: { build: "vite build", dev: "vite" },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  )}\n`;
}

export async function generateTypeScriptExample(version: string): Promise<GeneratedExample> {
  const mainTs = buildDomAppSource({
    eyebrow: "Plain TypeScript + Vite live example",
    importCss: true,
    summaryImport: true,
    typed: true,
  });
  const catalogs = await buildCatalogFiles({ "src/main.ts": mainTs, "src/summary.ts": TS_SUMMARY });
  return {
    buildCommand: "npm run build",
    description: "Generated plain TypeScript + Vite example running i18n-works with runtime locale switching.",
    devCommand: "npm run dev",
    entryFile: "/src/summary.ts",
    files: {
      ".codesandbox/setup.sh": NODE22_SETUP_SH,
      ".codesandbox/tasks.json": buildTasksJson({ devCommand: "npm run dev", port: 5173 }),
      ...catalogs,
      "i18n-works.config.js": buildI18nConfig(),
      "index.html": buildHtmlDocument("i18n-works TypeScript preview", "/src/main.ts"),
      "package.json": plainVitePkg("i18n-works-typescript-preview", version),
      "src/i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "src/main.ts": mainTs,
      "src/styles.css": REACT_EXAMPLE_STYLES,
      "src/summary.ts": TS_SUMMARY,
      "tsconfig.json": buildTsConfigJson(),
      "vite.config.ts": PLAIN_VITE_CONFIG,
    },
    key: "typescript",
    locales: EXAMPLE_LOCALES,
    port: 5173,
    setupCommand: "bash .codesandbox/setup.sh",
    tags: ["docs", "i18n-works", "typescript", "vite"],
    title: "i18n-works — Plain TypeScript + Vite live example",
    version,
  };
}

export async function generateWebComponentsExample(version: string): Promise<GeneratedExample> {
  const catalogs = await buildCatalogFiles({
    "src/inbox-element.ts": WEB_COMPONENT_ELEMENT,
    "src/main.ts": WEB_COMPONENTS_MAIN,
  });
  return {
    buildCommand: "npm run build",
    description: "Generated Web Components + Vite example running i18n-works with runtime locale switching.",
    devCommand: "npm run dev",
    entryFile: "/src/inbox-element.ts",
    files: {
      ".codesandbox/setup.sh": NODE22_SETUP_SH,
      ".codesandbox/tasks.json": buildTasksJson({ devCommand: "npm run dev", port: 5173 }),
      ...catalogs,
      "i18n-works.config.js": buildI18nConfig(),
      "index.html": buildHtmlDocument("i18n-works Web Components preview", "/src/main.ts"),
      "package.json": plainVitePkg("i18n-works-web-components-preview", version),
      "src/i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "src/inbox-element.ts": WEB_COMPONENT_ELEMENT,
      "src/main.ts": WEB_COMPONENTS_MAIN,
      "src/styles.css": REACT_EXAMPLE_STYLES,
      "tsconfig.json": buildTsConfigJson(),
      "vite.config.ts": PLAIN_VITE_CONFIG,
    },
    key: "web-components",
    locales: EXAMPLE_LOCALES,
    port: 5173,
    setupCommand: "bash .codesandbox/setup.sh",
    tags: ["docs", "i18n-works", "vite", "web-components"],
    title: "i18n-works — Web Components + Vite live example",
    version,
  };
}

export async function generateViteExample(version: string): Promise<GeneratedExample> {
  const mainTs = buildDomAppSource({ eyebrow: "Vite live example", importCss: true, typed: true });
  const catalogs = await buildCatalogFiles({ "src/main.ts": mainTs });
  return {
    buildCommand: "npm run build",
    description: "Generated Vite bundler example running i18n-works with runtime locale switching.",
    devCommand: "npm run dev",
    entryFile: "/src/main.ts",
    files: {
      ".codesandbox/setup.sh": NODE22_SETUP_SH,
      ".codesandbox/tasks.json": buildTasksJson({ devCommand: "npm run dev", port: 5173 }),
      ...catalogs,
      "i18n-works.config.js": buildI18nConfig(),
      "index.html": buildHtmlDocument("i18n-works Vite preview", "/src/main.ts"),
      "package.json": plainVitePkg("i18n-works-vite-preview", version),
      "src/i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "src/main.ts": mainTs,
      "src/styles.css": REACT_EXAMPLE_STYLES,
      "tsconfig.json": buildTsConfigJson(),
      "vite.config.ts": PLAIN_VITE_CONFIG,
    },
    key: "vite",
    locales: EXAMPLE_LOCALES,
    port: 5173,
    setupCommand: "bash .codesandbox/setup.sh",
    tags: ["bundler", "docs", "i18n-works", "vite"],
    title: "i18n-works — Vite live example",
    version,
  };
}
