import { REACT_EXAMPLE_STYLES } from "./react-styles";
import { buildCatalogFiles, buildI18nConfig, EXAMPLE_LOCALES, previewPathFor, VIRTUAL_TYPES_DTS } from "./shared";
import type { GeneratedExample } from "./types";

const TURBOPACK_LAYOUT_TSX = `import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "i18n-works Turbopack preview",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`;

const TURBOPACK_PAGE_TSX = `import { InboxClient } from "./InboxClient";

export default function HomePage() {
  return <InboxClient />;
}
`;

const TURBOPACK_CLIENT_TSX = `"use client";

import { useEffect, useState } from "react";
import { getLocale, locales, setLocale, subscribe, t, tt } from "virtual:i18n-works";

export function InboxClient() {
  const [locale, setCurrentLocale] = useState(getLocale());
  const [name, setName] = useState("Ada");
  const [count, setCount] = useState(3);
  const [saved, setSaved] = useState(false);

  useEffect(() => subscribe((next) => setCurrentLocale(next)), []);

  return (
    <main className="shell">
      <header className="header">
        <div>
          <p className="eyebrow">{t("Turbopack live example")}</p>
          <h1>{t("Inbox")}</h1>
        </div>
        <div className="locales">
          {locales.map((code) => (
            <button
              key={code}
              type="button"
              className={code === locale ? "pill active" : "pill"}
              onClick={() => void setLocale(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <section className="inbox" aria-label={t("Inbox")}>
        <p className="greeting">{t("Hello {name}", { name: name || "Ada" })}</p>
        <p className="files">{tt("{count} files", { count })}</p>
      </section>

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

const TURBOPACK_TSCONFIG = `${JSON.stringify(
  {
    compilerOptions: {
      allowJs: true,
      esModuleInterop: true,
      isolatedModules: true,
      jsx: "preserve",
      lib: ["dom", "dom.iterable", "esnext"],
      module: "esnext",
      moduleResolution: "bundler",
      noEmit: true,
      plugins: [{ name: "next" }],
      resolveJsonModule: true,
      skipLibCheck: true,
      strict: true,
      target: "ES2022",
    },
    include: ["next-env.d.ts", "i18n-works-virtual.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  },
  null,
  2,
)}\n`;

const TURBOPACK_BASE = previewPathFor("turbopack").replace(/\/$/, "");

function buildTurbopackPkg(version: string): string {
  return `${JSON.stringify(
    {
      dependencies: {
        "@i18n-works/bundler-turbopack": `^${version}`,
        "i18n-works": `^${version}`,
        next: "16.5.2",
        react: "19.3.1",
        "react-dom": "19.3.1",
      },
      devDependencies: {
        "@types/node": "^22.15.0",
        "@types/react": "^19.3.4",
        "@types/react-dom": "^19.3.0",
        typescript: "^5.9.3",
      },
      name: "i18n-works-turbopack-preview",
      private: true,
      scripts: { build: "next build", dev: "next dev" },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  )}\n`;
}

export async function generateTurbopackExample(version: string): Promise<GeneratedExample> {
  const catalogs = await buildCatalogFiles({ "app/InboxClient.tsx": TURBOPACK_CLIENT_TSX });
  return {
    buildCommand: "npm run build",
    description:
      "Generated Next.js App Router + Turbopack example running i18n-works with live runtime locale switching.",
    entryFile: "next.config.mjs",
    exampleDir: "bundler-turbopack",
    files: {
      ...catalogs,
      "app/globals.css": REACT_EXAMPLE_STYLES,
      "app/InboxClient.tsx": TURBOPACK_CLIENT_TSX,
      "app/layout.tsx": TURBOPACK_LAYOUT_TSX,
      "app/page.tsx": TURBOPACK_PAGE_TSX,
      "i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "i18n-works.config.js": buildI18nConfig({ include: ["app/**/*.{ts,tsx,js,jsx}"] }),
      "next.config.mjs": `import i18nWorks from "@i18n-works/bundler-turbopack";\n\nexport default {\n  basePath: "${TURBOPACK_BASE}",\n  images: { unoptimized: true },\n  output: "export",\n  reactStrictMode: true,\n  turbopack: i18nWorks(),\n};\n`,
      "package.json": buildTurbopackPkg(version),
      "tsconfig.json": TURBOPACK_TSCONFIG,
    },
    key: "turbopack",
    locales: EXAMPLE_LOCALES,
    outDir: "out",
    previewPath: previewPathFor("turbopack"),
    sourceFiles: ["next.config.mjs", "app/InboxClient.tsx", "i18n-works.config.js", ".i18n-works/locales/de.json"],
    title: "i18n-works — Turbopack live example",
    version,
  };
}
