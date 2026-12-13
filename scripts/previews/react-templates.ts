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
