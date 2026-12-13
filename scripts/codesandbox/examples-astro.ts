import { REACT_EXAMPLE_STYLES } from "./react-styles";
import {
  ALLOWED_HOSTS_SNIPPET,
  buildI18nConfig,
  buildTasksJson,
  EXAMPLE_LOCALES,
  NODE22_SETUP_SH,
  VIRTUAL_TYPES_DTS,
} from "./shared";
import type { GeneratedExample } from "./types";

const ASTRO_PAGE = `---
import { t } from "virtual:i18n-works";
import "../styles.css";
---

<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>i18n-works Astro preview</title>
  </head>
  <body>
    <main class="shell">
      <header class="header">
        <div>
          <p class="eyebrow" data-role="eyebrow">{t("Astro + Vite live example")}</p>
          <h1 data-role="title">{t("Inbox")}</h1>
        </div>
        <div class="locales" role="group" data-role="locales"></div>
      </header>

      <section class="inbox" data-role="inbox">
        <p class="greeting" data-role="greeting"></p>
        <p class="files" data-role="files"></p>
      </section>

      <div class="controls">
        <label class="field">
          <span data-role="name-label">{t("Name")}</span>
          <input type="text" value="Ada" data-role="name-input" />
        </label>

        <div class="field">
          <span data-role="count-label">{t("Count")}</span>
          <div class="stepper">
            <button type="button" data-role="dec">-</button>
            <output data-role="count">3</output>
            <button type="button" data-role="inc">+</button>
          </div>
        </div>

        <button type="button" class="save-btn" data-role="save">{t("Save")}</button>
      </div>
    </main>

    <script>
      import { getLocale, locales, setLocale, subscribe, t, tt } from "virtual:i18n-works";

      const LABELS: Record<string, string> = { de: "Deutsch", en: "English", es: "Español", fr: "Français" };
      let name = "Ada";
      let count = 3;
      let saved = false;

      const byRole = <T extends HTMLElement>(role: string) => document.querySelector<T>(\`[data-role="\${role}"]\`)!;

      function render() {
        const active = getLocale();
        byRole("eyebrow").textContent = t("Astro + Vite live example");
        byRole("title").textContent = t("Inbox");
        byRole("inbox").setAttribute("aria-label", t("Inbox"));
        byRole("greeting").textContent = t("Hello {name}", { name: name || "Ada" });
        byRole("files").textContent = tt("{count} files", { count });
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
            label.textContent = LABELS[code] ?? code;
            btn.append(upper, label);
            btn.addEventListener("click", () => void setLocale(code));
            return btn;
          }),
        );
      }

      byRole<HTMLInputElement>("name-input").addEventListener("input", (event) => {
        name = (event.target as HTMLInputElement).value;
        saved = false;
        render();
      });
      byRole("dec").addEventListener("click", () => { count = Math.max(0, count - 1); saved = false; render(); });
      byRole("inc").addEventListener("click", () => { count += 1; saved = false; render(); });
      byRole("save").addEventListener("click", () => { saved = true; render(); });
      subscribe(render);
      render();
    </script>
  </body>
</html>
`;

const ASTRO_CONFIG = `import { defineConfig } from "astro/config";
import i18nWorks from "i18n-works";

export default defineConfig({
  output: "static",
  vite: {
    plugins: [i18nWorks()],
    server: { allowedHosts: ${ALLOWED_HOSTS_SNIPPET} },
  },
});
`;

export function generateAstroExample(version: string): GeneratedExample {
  const pkg = JSON.stringify(
    {
      dependencies: {
        "@astrojs/compiler": "4.0.0",
        "@i18n-works/framework-astro": `^${version}`,
        astro: "^7.5.1",
        "i18n-works": `^${version}`,
      },
      name: "i18n-works-astro-preview",
      overrides: { "css-what": "8.1.0" },
      private: true,
      scripts: {
        build: "ASTRO_TELEMETRY_DISABLED=1 astro build",
        dev: "ASTRO_TELEMETRY_DISABLED=1 astro dev --host 0.0.0.0 --port 4321",
      },
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  );
  return {
    buildCommand: "npm run build",
    description: "Generated Astro + Vite example running i18n-works with runtime locale switching.",
    devCommand: "npm run dev",
    entryFile: "/src/pages/index.astro",
    files: {
      ".codesandbox/setup.sh": NODE22_SETUP_SH,
      ".codesandbox/tasks.json": buildTasksJson({ devCommand: "npm run dev", port: 4321 }),
      "astro.config.mjs": ASTRO_CONFIG,
      "i18n-works.config.js": buildI18nConfig({ include: ["src/**/*.{astro,ts,tsx,js,jsx}"], offlineProvider: true }),
      "package.json": `${pkg}\n`,
      "src/i18n-works-virtual.d.ts": VIRTUAL_TYPES_DTS,
      "src/pages/index.astro": ASTRO_PAGE,
      "src/styles.css": REACT_EXAMPLE_STYLES,
    },
    key: "astro",
    locales: EXAMPLE_LOCALES,
    port: 4321,
    setupCommand: "bash .codesandbox/setup.sh",
    tags: ["astro", "docs", "i18n-works", "vite"],
    title: "i18n-works — Astro + Vite live example",
    version,
  };
}
