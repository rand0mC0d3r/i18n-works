import { argumentNames, argumentProblems } from "../src/icu.js";

describe("argumentNames", () => {
  it("collects arguments nested in plural branches and ignores literals and #", () => {
    expect(argumentNames("{count, plural, one {# {name} file} other {# files for {owner}}}")).toStrictEqual(
      new Set(["count", "name", "owner"]),
    );
  });

  it("throws for a message that is not valid ICU", () => {
    expect(() => argumentNames("Use {")).toThrow(SyntaxError);
  });
});

describe("argumentProblems", () => {
  const source = "{count, plural, one {# file} other {# files}}";

  it("reports nothing for a translation that uses the same arguments with different text", () => {
    expect(argumentProblems(source, "{count, plural, one {# Datei} other {# Dateien}}")).toStrictEqual([]);
  });

  it("names a dropped placeholder, so the report shows which one went missing", () => {
    expect(argumentProblems("Hello {username}, {count} new", "Hallo, {count} neu")).toStrictEqual([
      "missing {username}",
    ]);
  });

  it("reports a renamed argument as both missing and unexpected", () => {
    expect(argumentProblems(source, "{anzahl, plural, one {# Datei} other {# Dateien}}")).toStrictEqual([
      "missing {count}",
      "unexpected {anzahl}",
    ]);
  });

  it("reports a translation that is not valid ICU", () => {
    expect(argumentProblems(source, "{count, plural, one {# Datei}")).toStrictEqual(["invalid ICU"]);
  });

  it("checks plain placeholders when the source is not valid ICU", () => {
    expect(argumentProblems("Hello {name} {", "Hallo {name}")).toStrictEqual([]);
    expect(argumentProblems("Hello {name} {", "Hallo")).toStrictEqual(["missing {name}"]);
  });

  it("requires an allowed extra argument, and rejects any other one", () => {
    const nobody = "{count, plural, =0 {Niemand} one {{name} bearbeitet} other {{name} und # weitere}}";
    expect(argumentProblems("{name} is editing", nobody)).toStrictEqual(["unexpected {count}"]);
    expect(argumentProblems("{name} is editing", nobody, ["count"])).toStrictEqual([]);
    expect(argumentProblems("{name} is editing", `${nobody} {owner}`, ["count"])).toStrictEqual(["unexpected {owner}"]);
  });
});
