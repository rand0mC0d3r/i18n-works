import { extractMessages, parseSource } from "@i18n-works/compiler";

import { astroAdapter, parseAstro } from "../src/index.js";

const ADAPTERS = [astroAdapter];

describe("parseAstro", () => {
  it("reports a template error with the file name", () => {
    expect(() => parseAstro('<p class="x>', "Broken.astro")).toThrow(/^Broken\.astro: Unterminated quoted attribute/u);
  });

  it("reports invalid frontmatter with the file name", () => {
    expect(() => parseAstro("---\nconst = ;\n---\n<p>x</p>", "Broken.astro")).toThrow(/^Broken\.astro: /u);
  });

  it("reports an invalid expression with the file name", () => {
    expect(() => parseAstro("<p>{const = ;}</p>", "Broken.astro")).toThrow(/^Broken\.astro: /u);
  });

  it("accepts comment-only, empty, and HTML-comment expressions", () => {
    expect(() =>
      parseAstro("<p>{/* a comment */}</p>\n<p>{ }</p>\n<p>{}</p>\n<p>{<!-- note -->}</p>", "Page.astro"),
    ).not.toThrow();
  });
});

describe("parsing Astro components", () => {
  it("splits an Astro component into its frontmatter and template regions", () => {
    const { regions } = parseSource("---\nconst a = 1;\n---\n<p>{a}</p>", "Page.astro", ADAPTERS);
    expect(regions).toHaveLength(2);
  });

  it("names the file when an Astro component is invalid", () => {
    expect(() => parseSource('<p class="x>', "Broken.astro", ADAPTERS)).toThrow(/^Broken\.astro: /u);
  });
});

describe("extracting from Astro files", () => {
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

  it("skips Astro files that do not import the runtime module", () => {
    expect(
      extractMessages('---\nconst a = t("Plain");\n---\n<p>{a}</p>', "Plain.astro", undefined, ADAPTERS),
    ).toStrictEqual([]);
  });

  it("extracts a translation inside markup nested in an expression", () => {
    const code = '---\nimport { t } from "virtual:i18n-works";\n---\n<main>{show && <b>{t("Nested")}</b>}</main>';
    const messages = extractMessages(code, "Page.astro", undefined, ADAPTERS);
    expect(messages.map((m) => m.source)).toStrictEqual(["Nested"]);
  });
});
