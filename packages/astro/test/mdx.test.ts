import { extractMessages, parseSource } from "@i18n-works/compiler";

import { astroAdapter, parseMdx } from "../src/index.js";

const ADAPTERS = [astroAdapter];

describe("parseMdx", () => {
  it("extracts ESM imports/exports and JSX expressions while skipping frontmatter, code fences, inline code, and escapes", () => {
    const code = [
      "---",
      "title: Guide",
      "note: t('not code')",
      "---",
      "",
      'import { t } from "virtual:i18n-works";',
      'export const heading = t("Overview");',
      "",
      "# {t('Hello')}",
      "",
      "Use `t('inline example')` or ``t('double tick')`` in prose.",
      "",
      "Escaped \\{not an expression} stays prose.",
      "",
      "```tsx",
      't("inside code fence");',
      "```",
      "",
      "~~~js",
      't("inside tilde fence");',
      "~~~",
      "",
      "<Callout title={t('Tip')}>{t('Body')}</Callout>",
      "",
    ].join("\n");

    const messages = extractMessages(code, "Guide.mdx", undefined, ADAPTERS);
    expect(messages.map((m) => [m.source, m.component, code.slice(m.start, m.end)])).toStrictEqual([
      ["Overview", "Guide", 't("Overview")'],
      ["Hello", "Guide", "t('Hello')"],
      ["Tip", "Guide", "t('Tip')"],
      ["Body", "Guide", "t('Body')"],
    ]);
  });
});

describe("parseMdx expressions and boundaries", () => {
  it("handles comment-only, empty, nested-object, and string-brace expressions", () => {
    const code = [
      'import { t } from "virtual:i18n-works";',
      "{/* comment */}",
      "{ }",
      "{}",
      '{t("Value {x}", { x: 1 })}',
      '{/* block } */ t("After block")}',
      '{(() => { // line }\nreturn t("After line"); })()}',
    ].join("\n");

    const messages = extractMessages(code, "Expr.mdx", undefined, ADAPTERS);
    expect(messages.map((m) => m.source)).toStrictEqual(["Value {x}", "After block", "After line"]);
  });

  it("handles MDX without frontmatter, unclosed frontmatter, unclosed fences, and unclosed inline code", () => {
    expect(() => parseMdx("Plain text with `unclosed tick", "Open.mdx")).not.toThrow();
    expect(() => parseMdx("```ts\nconst x = 1;", "Fence.mdx")).not.toThrow();
    expect(() => parseMdx("---\ntitle: Only open", "Fm.mdx")).not.toThrow();
    expect(parseMdx("---\ntitle: A\n---\n{1}", "Fm2.mdx")).toHaveLength(1);
  });
});

describe("parseMdx edge cases and adapter integration", () => {
  it("handles multiline ESM statements with comments and quotes", () => {
    const code = [
      'import {\n  t, // helper\n  /* note */ tt,\n} from "virtual:i18n-works";',
      'export const msg = t("Multi");',
    ].join("\n");

    const messages = extractMessages(code, "Multi.mdx", undefined, ADAPTERS);
    expect(messages.map((m) => m.source)).toStrictEqual(["Multi"]);
  });

  it("reports an unterminated JSX expression with the file name", () => {
    expect(() => parseMdx("{t('oops')", "Broken.mdx")).toThrow(/^Broken\.mdx: Unterminated JSX expression\./u);
  });

  it("skips MDX files that do not import the runtime module", () => {
    expect(
      extractMessages('---\ntitle: Plain\n---\n<p>{t("Ignored")}</p>', "Plain.mdx", undefined, ADAPTERS),
    ).toStrictEqual([]);
  });

  it("computes importSlot after frontmatter or at offset 0", () => {
    const withFm = "---\ntitle: Hi\n---\n\n# Hello\n";
    const slotFm = astroAdapter.importSlot(withFm, "Doc.mdx");
    expect(slotFm.offset).toBe("---\ntitle: Hi\n---\n".length);
    expect(slotFm.format('import { t } from "virtual:i18n-works";')).toBe(
      '\nimport { t } from "virtual:i18n-works";\n',
    );

    const slotNoFm = astroAdapter.importSlot("# Hello\n", "Doc.mdx");
    expect(slotNoFm.offset).toBe(0);
    expect(slotNoFm.format('import { t } from "virtual:i18n-works";')).toBe(
      'import { t } from "virtual:i18n-works";\n',
    );
  });

  it("parses through parseSource using astroAdapter", () => {
    const { regions } = parseSource('import { t } from "virtual:i18n-works";\n{t("Hi")}', "Page.mdx", ADAPTERS);
    expect(regions).toHaveLength(2);
  });

  it("handles escaped quotes, triple ticks inside inline code, and unterminated quotes", () => {
    expect(() => parseMdx("Use `a `` b` and `ok`.", "Ticks.mdx")).not.toThrow();
    expect(() => parseMdx('{t("escaped \\"quote\\"")}', "Esc.mdx")).not.toThrow();
    expect(() => parseMdx('{"unterminated', "BadQuote.mdx")).toThrow(/Unterminated JSX expression/u);
    expect(() => parseMdx('import { t } from "virtual:i18n-works"\n{t("NoSemi")}', "NoSemi.mdx")).not.toThrow();
    expect(() => parseMdx("```\nline1", "SingleFence.mdx")).not.toThrow();
    expect(extractMessages("```js\nconst a = 1;\n```", "OnlyFence.mdx", undefined, ADAPTERS)).toStrictEqual([]);
  });
});
