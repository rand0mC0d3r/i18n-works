import { astroAdapter } from "../../src/compiler/astro.js";
import { extractMessages } from "../../src/compiler/extract.js";
import { parseSource } from "../../src/compiler/parse.js";
import { svelteAdapter } from "../../src/compiler/svelte.js";
import { createFingerprint } from "../../src/identity/fingerprint.js";
import type { ExtractedMessage } from "../../src/types.js";

const RUNTIME = `import { t } from "virtual:i18n-works";\n`;
const ADAPTERS = [svelteAdapter, astroAdapter];
const extract = (code: string): ExtractedMessage[] => extractMessages(code, "App.tsx");
const sources = (code: string): string[] => extract(code).map((message) => message.source);

describe("parsing", () => {
  it("reports a syntax error with the file name", () => {
    expect(() => parseSource("export const = ;", "Broken.tsx")).toThrow(/^Broken\.tsx: /u);
  });

  it("skips parsing a module that does not import the runtime module, so its syntax is not checked", () => {
    expect(extract("export const = ;")).toStrictEqual([]);
  });

  it("still reports a syntax error in a module that imports the runtime module", () => {
    expect(() => extract(`${RUNTIME}export const = ;`)).toThrow(/App\.tsx/u);
  });
});

describe("t() calls", () => {
  it("extracts the string passed to t imported from the runtime module", () => {
    expect(sources(`${RUNTIME}export const A = () => <p>{t("Save")}</p>;`)).toStrictEqual(["Save"]);
  });

  it("normalises the source text and records the whole call range", () => {
    const code = `${RUNTIME}export const A = () => t("  Save   changes ");`;
    const [message] = extract(code);
    expect(message).toMatchObject({
      end: code.indexOf('")') + 2,
      file: "App.tsx",
      fingerprint: createFingerprint({ source: "Save changes" }),
      source: "Save changes",
      start: code.indexOf('t("'),
    });
  });

  it("follows an aliased import and an import placed after the call", () => {
    const code = `export const A = () => tr("Save");\nimport { t as tr } from "virtual:i18n-works";`;
    expect(sources(code)).toStrictEqual(["Save"]);
  });

  it("ignores a t() call whose function is not imported from the runtime module", () => {
    expect(sources(`import { t } from "i18next";\nexport const A = () => t("Save");`)).toStrictEqual([]);
    expect(sources(`export const A = () => t("Save");`)).toStrictEqual([]);
  });

  it("ignores calls that are not a single string literal with letters", () => {
    const calls = [`t(name)`, `t()`, `t("123")`, "t(`Save`)", `i18n.t("Save")`];
    for (const call of calls) {
      expect(sources(`${RUNTIME}export const A = () => ${call};`)).toStrictEqual([]);
    }
  });

  it("accepts a second argument of values and records where it starts", () => {
    const code = `${RUNTIME}export const A = () => t("{count, plural, one {# file} other {# files}}", { count });`;
    const [message] = extract(code);
    expect(message.source).toBe("{count, plural, one {# file} other {# files}}");
    expect(message.valuesStart).toBe(code.indexOf("{ count"));
  });
});

describe("auto-plural and tauto() calls", () => {
  it("extracts aliased tt() calls as auto-plural messages", () => {
    const code = `import { tt as countItems } from "virtual:i18n-works";\nexport const A = () => countItems("{count} items", { count: 5 });`;
    const [message] = extract(code);
    expect(message.source).toBe("{count} items");
    expect(message.autoPlural).toBeTruthy();
  });

  it("extracts a third-argument hint from tt() calls", () => {
    const code = `import { tt } from "virtual:i18n-works";\nexport const A = () => tt("{count} seconds ago", { count }, "Use Now when count is 0");`;
    const [message] = extract(code);
    expect(message.autoPlural).toBeTruthy();
    expect(message.hint).toBe("Use Now when count is 0");
  });

  it("extracts tauto() calls with a free-form hint and no auto-plural flag", () => {
    const code = `import { tauto } from "virtual:i18n-works";\nexport const A = () => tauto("Hello {name}", { name: "John" }, "Be very formal");`;
    const [message] = extract(code);
    expect(message.source).toBe("Hello {name}");
    expect(message.hint).toBe("Be very formal");
    expect(message.autoPlural).toBeUndefined();
    expect(message.valuesStart).toBe(code.indexOf("{ name"));
  });

  it("extracts tauto() calls whose second string argument is the hint, with no values", () => {
    const code = `import { tauto } from "virtual:i18n-works";\nexport const A = () => tauto("Hello", "Be very formal");`;
    const [message] = extract(code);
    expect(message).toMatchObject({ autoPlural: undefined, hint: "Be very formal", source: "Hello" });
    expect(message.valuesStart).toBeUndefined();
    expect(message.fingerprint).toBe(createFingerprint({ hint: "Be very formal", source: "Hello" }));
  });

  it("skips a tauto() call that passes a string hint and a third argument", () => {
    expect(
      sources(`import { tauto } from "virtual:i18n-works";\nexport const A = () => tauto("Hello", "a", "b");`),
    ).toStrictEqual([]);
  });
});

describe("rejected and skipped calls", () => {
  it("skips a call whose values are a spread, since its arguments are not known statically", () => {
    expect(sources(`${RUNTIME}export const A = (v) => t("Hello {name}", ...[v]);`)).toStrictEqual([]);
  });

  it("rejects a message with values that is not valid ICU, naming the file", () => {
    expect(() => extract(`${RUNTIME}export const A = () => t("Use {", { a: 1 });`)).toThrow(
      /App\.tsx: t\(\) message is not valid ICU MessageFormat/u,
    );
  });

  it("ignores JSX text and attributes, which are no longer extracted", () => {
    expect(sources(`export const A = () => <button title="Close">Save</button>;`)).toStrictEqual([]);
  });
});

describe("component names", () => {
  it("names messages after a variable-assigned arrow function", () => {
    const [message] = extract(`${RUNTIME}export const Header = () => t("Welcome");`);
    expect(message.component).toBe("Header");
  });

  it("names messages after a function declaration", () => {
    const [message] = extract(`${RUNTIME}export function Footer() { return t("Bye"); }`);
    expect(message.component).toBe("Footer");
  });

  it("uses <anonymous> for an unnamed function and <module> outside any function", () => {
    const [anonymous] = extract(`${RUNTIME}export default function () { return t("Anon"); }`);
    expect(anonymous.component).toBe("<anonymous>");
    const [moduleLevel] = extract(`${RUNTIME}export const label = t("Top");`);
    expect(moduleLevel.component).toBe("<module>");
  });

  it("names messages in a class method by the enclosing module, not the method", () => {
    const [message] = extract(`${RUNTIME}class View { render() { return t("Method"); } }`);
    expect(message.component).toBe("<module>");
  });
});

describe("Svelte files", () => {
  it("extracts t() calls from a Svelte script and its markup, named after the component", () => {
    const code = `<script lang="ts">\n  import { t } from "virtual:i18n-works";\n  const label = t("Save");\n</script>\n\n<button title={t("Close")}>{t("Open")}</button>\n`;
    const messages = extractMessages(code, "Counter.svelte", undefined, ADAPTERS);
    expect(messages.map((m) => [m.source, m.component, code.slice(m.start, m.end)])).toStrictEqual([
      ["Save", "Counter", 't("Save")'],
      ["Close", "Counter", 't("Close")'],
      ["Open", "Counter", 't("Open")'],
    ]);
  });

  it("names module script code by the module scope and markup by the component", () => {
    const code = `<script context="module">\n  import { t } from "virtual:i18n-works";\n  export const title = t("Module");\n</script>\n<p>{t("Markup")}</p>\n`;
    const messages = extractMessages(code, "Mod.svelte", undefined, ADAPTERS);
    expect(messages.map((m) => [m.source, m.component])).toStrictEqual([
      ["Module", "<module>"],
      ["Markup", "Mod"],
    ]);
  });

  it("reports the values of a Svelte markup call with their exact range", () => {
    const code = `<script>\n  import { t } from "virtual:i18n-works";\n</script>\n<p>{t("{count} files", { count })}</p>\n`;
    const [message] = extractMessages(code, "Files.svelte", undefined, ADAPTERS);
    expect(code.slice(message.valuesStart, message.end - 1)).toBe("{ count }");
  });
});

describe("Astro files", () => {
  it("extracts Astro frontmatter, attributes and expressions with exact source ranges after multibyte text", () => {
    const code = [
      "---",
      'import { t } from "virtual:i18n-works";',
      'const title = t("Welcome");',
      "---",
      '<h1 title={t("Hover")}>{t("Hello")}</h1>',
      "<p>{/* a comment */}</p>",
      '<b class={t("Cls")} data-x="plain">{"é"} {t("Émoji 🎉 done")}</b>',
      "",
    ].join("\n");
    const messages = extractMessages(code, "Page.astro", undefined, ADAPTERS);
    expect(messages.map((m) => [m.source, m.component, code.slice(m.start, m.end)])).toStrictEqual([
      ["Welcome", "Page", 't("Welcome")'],
      ["Hover", "Page", 't("Hover")'],
      ["Hello", "Page", 't("Hello")'],
      ["Cls", "Page", 't("Cls")'],
      ["Émoji 🎉 done", "Page", 't("Émoji 🎉 done")'],
    ]);
  });
});

describe("Svelte and Astro files without the runtime module", () => {
  it("skips Svelte and Astro files that do not import the runtime module", () => {
    expect(extractMessages('<p>{t("Plain")}</p>', "Plain.svelte", undefined, ADAPTERS)).toStrictEqual([]);
    expect(
      extractMessages('---\nconst a = t("Plain");\n---\n<p>{a}</p>', "Plain.astro", undefined, ADAPTERS),
    ).toStrictEqual([]);
  });
});
