import { REACT_EXAMPLE_STYLES } from "./react-styles";
import { REACT_EXAMPLE_INBOX_TSX } from "./react-templates";
import { buildCatalogFiles, buildI18nConfig, EXAMPLE_LOCALES, previewPathFor, VIRTUAL_TYPES_DTS } from "./shared";
import type { GeneratedExample } from "./types";

const REACT_ROUTER_BASE = previewPathFor("react-router");
const TANSTACK_BASE = previewPathFor("tanstack-start");
const TANSTACK_BASEPATH = TANSTACK_BASE.replace(/\/$/, "");

const REACT_ROUTER_ROOT = `import type { ReactNode } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration } from "react-router";
import "./styles.css";

export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>i18n-works React Router 8 preview</title>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}
`;

const TANSTACK_ROOT = `import type { ReactNode } from "react";
import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    links: [{ href: appCss, rel: "stylesheet" }],
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
      { title: "i18n-works TanStack Start preview" },
    ],
  }),
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}
`;

const TANSTACK_ROUTER = `import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    basepath: "${TANSTACK_BASEPATH}",
    defaultPreload: "intent",
    routeTree,
    scrollRestoration: true,
  });
}
`;

const RUNTIME_REACT_VIEW_TEMPLATE = `import { useState, useSyncExternalStore } from "react";
import { getLocale, getVersion, locales, setLocale, subscribe, t } from "virtual:i18n-works";

import { Inbox } from "__INBOX_IMPORT__";

const LOCALE_LABELS: Record<string, string> = { de: "Deutsch", en: "English", es: "Español", fr: "Français" };

export function LiveInboxApp() {
  useSyncExternalStore(subscribe, getVersion, getVersion);
  const activeLocale = getLocale();
  const [name, setName] = useState("Ada");
  const [count, setCount] = useState(3);
  const [saved, setSaved] = useState(false);

  return (
    <main className="shell">
      <header className="header">
        <div>
          <p className="eyebrow">{t("__EYEBROW__")}</p>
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
          <input type="text" value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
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
`;

function buildRuntimeReactView(eyebrow: string, inboxImport: string): string {
  return RUNTIME_REACT_VIEW_TEMPLATE.replace("__EYEBROW__", eyebrow).replace("__INBOX_IMPORT__", inboxImport);
}

function buildReactRouterPkg(version: string): string {
  return `${JSON.stringify(
    {
      dependencies: {
        "@react-router/node": "8.5.4",
        "@react-router/serve": "8.5.4",
        "i18n-works": `^${version}`,
        isbot: "^5.2.5",
        react: "^19.3.1",
        "react-dom": "^19.3.1",
        "react-router": "8.5.4",
      },
      devDependencies: {
        "@react-router/dev": "8.5.4",
        "@types/node": "^22.15.0",
        "@types/react": "^19.3.3",
        "@types/react-dom": "^19.3.0",
        typescript: "^5.9.3",
        vite: "8.4.2",
      },
      name: "i18n-works-react-router-preview",
      private: true,
      scripts: { build: "react-router build", dev: "react-router dev" },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  )}\n`;
}

function buildTanstackPkg(version: string): string {
  return `${JSON.stringify(
    {
      dependencies: {
        "@tanstack/react-router": "1.171.0",
        "@tanstack/react-start": "1.170.1",
        "i18n-works": `^${version}`,
        nitro: "^3.0.261211-rc",
        react: "^19.3.1",
        "react-dom": "^19.3.1",
      },
      devDependencies: {
        "@types/node": "^22.15.0",
        "@types/react": "^19.3.3",
        "@types/react-dom": "^19.3.0",
        "@vitejs/plugin-react": "^6.3.1",
        typescript: "^5.9.3",
        vite: "8.4.2",
      },
      name: "i18n-works-tanstack-start-preview",
      overrides: { rolldown: "1.3.4" },
      private: true,
      scripts: { build: "vite build", dev: "vite dev" },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  )}\n`;
}

export async function generateReactRouterExample(version: string): Promise<GeneratedExample> {
  const homeTsx = `${buildRuntimeReactView("React Router 8 + Vite live example", "../components/Inbox")}\nexport default function Home() {\n  return <LiveInboxApp />;\n}\n`;
  const catalogs = await buildCatalogFiles({
    "app/components/Inbox.tsx": REACT_EXAMPLE_INBOX_TSX,
    "app/routes/home.tsx": homeTsx,
  });
  return {
    buildCommand: "npm run build",
    description: "Generated React Router 8 + Vite example running i18n-works with runtime locale switching.",
    entryFile: "app/components/Inbox.tsx",
    exampleDir: "framework-react-router",
    files: {
      ...catalogs,
      "app/components/Inbox.tsx": REACT_EXAMPLE_INBOX_TSX,
      "app/i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "app/root.tsx": REACT_ROUTER_ROOT,
      "app/routes.ts": `import { index } from "@react-router/dev/routes";\n\nexport default [index("routes/home.tsx")];\n`,
      "app/routes/home.tsx": homeTsx,
      "app/styles.css": REACT_EXAMPLE_STYLES,
      "i18n-works.config.js": buildI18nConfig({ include: ["app/**/*.{ts,tsx,js,jsx}"] }),
      "package.json": buildReactRouterPkg(version),
      "react-router.config.ts": `import type { Config } from "@react-router/dev/config";\n\nexport default {\n  basename: "${REACT_ROUTER_BASE}",\n  ssr: false,\n} satisfies Config;\n`,
      "vite.config.ts": `import { reactRouter } from "@react-router/dev/vite";\nimport i18nWorks from "i18n-works/vite";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({\n  base: "${REACT_ROUTER_BASE}",\n  plugins: [i18nWorks(), reactRouter()],\n});\n`,
    },
    key: "react-router",
    locales: EXAMPLE_LOCALES,
    outDir: "build/client",
    previewPath: REACT_ROUTER_BASE,
    sourceFiles: [
      "app/components/Inbox.tsx",
      "app/routes/home.tsx",
      "vite.config.ts",
      "react-router.config.ts",
      "i18n-works.config.js",
      ".i18n-works/locales/de.json",
    ],
    title: "i18n-works — React Router 8 + Vite live example",
    version,
  };
}

export async function generateTanstackStartExample(version: string): Promise<GeneratedExample> {
  const indexTsx = `import { createFileRoute } from "@tanstack/react-router";\n${buildRuntimeReactView("TanStack Start + Vite live example", "../components/Inbox")}\nexport const Route = createFileRoute("/")({ component: LiveInboxApp });\n`;
  const catalogs = await buildCatalogFiles({
    "src/components/Inbox.tsx": REACT_EXAMPLE_INBOX_TSX,
    "src/routes/index.tsx": indexTsx,
  });
  return {
    buildCommand: "npm run build",
    description: "Generated TanStack Start + Vite example running i18n-works with runtime locale switching.",
    entryFile: "src/components/Inbox.tsx",
    exampleDir: "framework-tanstack-start",
    files: {
      ...catalogs,
      "i18n-works.config.js": buildI18nConfig(),
      "package.json": buildTanstackPkg(version),
      "src/components/Inbox.tsx": REACT_EXAMPLE_INBOX_TSX,
      "src/i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "src/router.tsx": TANSTACK_ROUTER,
      "src/routes/__root.tsx": TANSTACK_ROOT,
      "src/routes/index.tsx": indexTsx,
      "src/styles.css": REACT_EXAMPLE_STYLES,
      "tsr.config.json": `{\n  "target": "react"\n}\n`,
      "vite.config.ts": `import { tanstackStart } from "@tanstack/react-start/plugin/vite";\nimport viteReact from "@vitejs/plugin-react";\nimport i18nWorks from "i18n-works/vite";\nimport { nitro } from "nitro/vite";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({\n  base: "${TANSTACK_BASE}",\n  plugins: [\n    i18nWorks(),\n    nitro({ rollupConfig: { external: [/^@sentry\\//] } }),\n    tanstackStart({\n      prerender: { enabled: true },\n      router: { basepath: "${TANSTACK_BASEPATH}" },\n    }),\n    viteReact(),\n  ],\n});\n`,
    },
    key: "tanstack-start",
    locales: EXAMPLE_LOCALES,
    outDir: ".output/public",
    previewPath: TANSTACK_BASE,
    sourceFiles: [
      "src/components/Inbox.tsx",
      "src/routes/index.tsx",
      "vite.config.ts",
      "i18n-works.config.js",
      ".i18n-works/locales/de.json",
    ],
    title: "i18n-works — TanStack Start + Vite live example",
    version,
  };
}
