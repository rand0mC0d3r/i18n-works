import { createFingerprint } from "@i18n-works/core";
import type { ExtractedMessage } from "@i18n-works/core";

import { extractMessages } from "../src/extract.js";
import { parseSource } from "../src/parse.js";

const RUNTIME = `import { t } from "virtual:i18n-works";\n`;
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

  it("follows an aliased import, string-named import specifier, and an import placed after the call", () => {
    const code = [
      `export const A = () => tr("Save") + str("Load");`,
      `import i18n, { t as tr, "t" as str } from "virtual:i18n-works";`,
      `void i18n;`,
    ].join("\n");
    expect(sources(code)).toStrictEqual(["Save", "Load"]);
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

  it("skips tt() and tauto() calls whose hint is not a string literal", () => {
    expect(
      sources(
        `import { tauto, tt } from "virtual:i18n-works";\nexport const A = (hint) => [tt("{count} items", { count: 1 }, hint), tauto("Hello", { name: "x" }, hint)];`,
      ),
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

  it("names messages in class or object methods by the enclosing scope, and plain function properties as <anonymous>", () => {
    const [classMethod] = extract(`${RUNTIME}class View { render() { return t("Method"); } }`);
    expect(classMethod.component).toBe("<module>");
    const [shorthandMethod] = extract(`${RUNTIME}const view = { render() { return t("Shorthand"); } };`);
    expect(shorthandMethod.component).toBe("<module>");
    const [getter] = extract(`${RUNTIME}const view = { get label() { return t("Getter"); } };`);
    expect(getter.component).toBe("<module>");
    const [fnProperty] = extract(`${RUNTIME}const view = { render: function () { return t("FnProp"); } };`);
    expect(fnProperty.component).toBe("<anonymous>");
  });

  it("keeps the fingerprint stable when the t() call moves to another component", () => {
    const [before] = extract(`${RUNTIME}export const A = () => t("Save");`);
    const [after] = extract(`${RUNTIME}export const Submit = () => t("Save");`);
    expect(after.fingerprint).toBe(before.fingerprint);
  });
});
