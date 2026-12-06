import { describe, expect, it } from "vitest";

import { argumentNames, keepsArguments } from "../src/icu.js";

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

describe("keepsArguments", () => {
  const source = "{count, plural, one {# file} other {# files}}";

  it("accepts a translation that uses the same arguments with different text", () => {
    expect(keepsArguments(source, "{count, plural, one {# Datei} other {# Dateien}}")).toBeTruthy();
  });

  it("rejects a translation that drops or renames an argument", () => {
    expect(keepsArguments(source, "{anzahl, plural, one {# Datei} other {# Dateien}}")).toBeFalsy();
    expect(keepsArguments("Hello {name}, {count} new", "Hallo {name}")).toBeFalsy();
  });

  it("rejects a translation that is not valid ICU", () => {
    expect(keepsArguments(source, "{count, plural, one {# Datei}")).toBeFalsy();
  });

  it("accepts any translation when the source is not valid ICU", () => {
    expect(keepsArguments("Use {", "Verwende {")).toBeTruthy();
  });

  it("accepts an allowed extra argument, but still rejects any other one", () => {
    const nobody = "{count, plural, =0 {Niemand} one {{name} bearbeitet} other {{name} und # weitere}}";
    expect(keepsArguments("{name} is editing", nobody)).toBeFalsy();
    expect(keepsArguments("{name} is editing", nobody, ["count"])).toBeTruthy();
    expect(keepsArguments("{name} is editing", `${nobody} {owner}`, ["count"])).toBeFalsy();
  });
});
