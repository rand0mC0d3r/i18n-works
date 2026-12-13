const DOM_SHELL_HTML = `  <header class="header">
    <div>
      <p class="eyebrow" data-role="eyebrow"></p>
      <h1 data-role="title"></h1>
    </div>
    <div class="locales" role="group" data-role="locales"></div>
  </header>
  <section class="inbox" data-role="inbox">
    <p class="greeting" data-role="greeting"></p>
    <p class="files" data-role="files"></p>
  </section>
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
  </div>`;

const DOM_RENDER_TAIL = `  byRole("name-label").textContent = t("Name");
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
}`;

const DOM_TAIL_LISTENERS = `byRole("dec").addEventListener("click", () => { count = Math.max(0, count - 1); saved = false; render(); });
byRole("inc").addEventListener("click", () => { count += 1; saved = false; render(); });
byRole("save").addEventListener("click", () => { saved = true; render(); });
subscribe(render);
render();`;

/** Generates the shared interactive DOM app used by Vite, TypeScript, and bundler previews. */
export function buildDomAppSource(options: {
  eyebrow: string;
  importCss?: boolean;
  summaryImport?: boolean;
  typed?: boolean;
}): string {
  const isTs = options.typed === true;
  const helperImport = options.summaryImport === true ? `import { fileSummary, greeting } from "./summary";\n` : "";
  const cssImport = options.importCss === true ? `import "./styles.css";\n` : "";
  const extraImports = options.summaryImport === true ? "t" : "t, tt";
  const greetExpr =
    options.summaryImport === true ? `greeting(name || "Ada")` : `t("Hello {name}", { name: name || "Ada" })`;
  const filesExpr = options.summaryImport === true ? `fileSummary(count)` : `tt("{count} files", { count })`;
  const labelsType = isTs ? ": Record<string, string>" : "";
  const byRoleDecl = isTs
    ? `const byRole = <T extends HTMLElement>(role: string): T => shell.querySelector<T>(\`[data-role="\${role}"]\`)!;`
    : `const byRole = (role) => shell.querySelector(\`[data-role="\${role}"]\`);`;
  const inputTarget = isTs
    ? `byRole<HTMLInputElement>("name-input").addEventListener("input", (event) => { name = (event.target as HTMLInputElement).value; saved = false; render(); });`
    : `byRole("name-input").addEventListener("input", (event) => { name = event.target.value; saved = false; render(); });`;

  return `import { getLocale, locales, setLocale, subscribe, ${extraImports} } from "virtual:i18n-works";
${helperImport}${cssImport}
const LOCALE_LABELS${labelsType} = { de: "Deutsch", en: "English", es: "Español", fr: "Français" };
let name = "Ada";
let count = 3;
let saved = false;
const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");
const shell = document.createElement("main");
shell.className = "shell";
shell.innerHTML = \`\n${DOM_SHELL_HTML}\n\`;
root.append(shell);
${byRoleDecl}

function render() {
  const active = getLocale();
  byRole("eyebrow").textContent = t("${options.eyebrow}");
  byRole("title").textContent = t("Inbox");
  byRole("inbox").setAttribute("aria-label", t("Inbox"));
  byRole("greeting").textContent = ${greetExpr};
  byRole("files").textContent = ${filesExpr};
${DOM_RENDER_TAIL}

${inputTarget}
${DOM_TAIL_LISTENERS}
`;
}
