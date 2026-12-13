import { REACT_EXAMPLE_STYLES } from "./react-styles";
import {
  buildCatalogFiles,
  buildI18nConfig,
  buildTasksJson,
  EXAMPLE_LOCALES,
  NODE22_SETUP_SH,
  VIRTUAL_TYPES_DTS,
} from "./shared";
import type { GeneratedExample } from "./types";

const NEXT_LAYOUT_TSX = `import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "i18n-works Next.js preview",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`;

const NEXT_PAGE_TSX = `import { InboxClient } from "./InboxClient";

export default function HomePage() {
  return <InboxClient />;
}
`;

const NEXT_CLIENT_TSX = `"use client";

import { useState } from "react";
import { t, tt } from "virtual:i18n-works";

export function InboxClient() {
  const [name, setName] = useState("Ada");
  const [count, setCount] = useState(3);
  const [saved, setSaved] = useState(false);

  return (
    <main className="shell">
      <header className="header">
        <div>
          <p className="eyebrow">{t("Next.js + webpack live example")}</p>
          <h1>{t("Inbox")}</h1>
        </div>
        <div className="locales">
          <span className="pill active">EN</span>
          <span className="pill">delivery: build</span>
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

const NEXT_TSCONFIG = `${JSON.stringify(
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

function buildNextPkg(version: string): string {
  return `${JSON.stringify(
    {
      dependencies: {
        "@i18n-works/framework-next": `^${version}`,
        "i18n-works": `^${version}`,
        next: "16.5.1",
        react: "19.3.1",
        "react-dom": "19.3.1",
      },
      devDependencies: {
        "@types/node": "^22.15.0",
        "@types/react": "^19.3.3",
        "@types/react-dom": "^19.3.0",
        typescript: "^5.9.3",
      },
      name: "i18n-works-next-preview",
      private: true,
      scripts: {
        build: "next build --webpack",
        dev: "next dev --webpack --hostname 0.0.0.0 --port 3000",
        start: "next start --hostname 0.0.0.0 --port 3000",
      },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  )}\n`;
}

export async function generateNextExample(version: string): Promise<GeneratedExample> {
  const catalogs = await buildCatalogFiles({ "app/InboxClient.tsx": NEXT_CLIENT_TSX });
  return {
    buildCommand: "npm run build",
    description: "Generated Next.js App Router + webpack example running i18n-works.",
    devCommand: "npm run dev",
    entryFile: "/app/InboxClient.tsx",
    files: {
      ".codesandbox/setup.sh": NODE22_SETUP_SH,
      ".codesandbox/tasks.json": buildTasksJson({ devCommand: "npm run dev", port: 3000 }),
      ...catalogs,
      "app/globals.css": REACT_EXAMPLE_STYLES,
      "app/InboxClient.tsx": NEXT_CLIENT_TSX,
      "app/layout.tsx": NEXT_LAYOUT_TSX,
      "app/page.tsx": NEXT_PAGE_TSX,
      "i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "i18n-works.config.js": buildI18nConfig({ delivery: "build", include: ["app/**/*.{ts,tsx,js,jsx}"] }),
      "next.config.mjs": `import { withI18nWorks } from "@i18n-works/framework-next";\n\nexport default withI18nWorks({ reactStrictMode: true });\n`,
      "package.json": buildNextPkg(version),
      "tsconfig.json": NEXT_TSCONFIG,
    },
    key: "next",
    locales: EXAMPLE_LOCALES,
    port: 3000,
    setupCommand: "bash .codesandbox/setup.sh",
    tags: ["docs", "i18n-works", "next", "webpack"],
    title: "i18n-works — Next.js + webpack live example",
    version,
  };
}
