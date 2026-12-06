import { describe, expect, it } from "vitest";

import { comparisonRows, formatLanguageList, messageTotal, withSourceText } from "../../src/cli/browse-model.js";
import { createPaint } from "../../src/cli/browse-style.js";
import type { StatsReport } from "../../src/core/stats.js";
import { de, en, fr, language, languages, stripAnsi } from "./browse-model.helpers.js";

describe("comparisonRows", () => {
  it("unions the IDs of both files in left-first order, with each side's text", () => {
    expect(comparisonRows(en.file, de.file)).toStrictEqual([
      { id: "a", left: "Hello", right: "Hallo", source: "Hello" },
      { id: "b", left: "Bye", right: undefined, source: "Bye" },
    ]);
  });

  it("takes the source from the right file when the left one does not record it", () => {
    expect(comparisonRows(de.file, fr.file)).toContainEqual({
      id: "c",
      left: undefined,
      right: "Merci",
      source: "Thanks",
    });
  });

  it("ignores inherited object properties when looking up an ID", () => {
    const left = { messages: {}, sources: {} };
    const right = { messages: { toString: "text" }, sources: {} };
    expect(comparisonRows(left, right)).toStrictEqual([
      { id: "toString", left: undefined, right: "text", source: undefined },
    ]);
  });
});

describe("withSourceText", () => {
  it("fills the source language's missing messages from the sources other files record", () => {
    const sparse = [language("en", { a: "Hello" }, { a: "Hello", b: "Bye" }), de, fr];
    const filled = withSourceText(sparse, "en");
    expect(filled[0].file.messages).toStrictEqual({ a: "Hello", b: "Bye", c: "Thanks" });
    expect(filled[1]).toBe(de);
    expect(messageTotal(filled)).toBe(3);
  });

  it("keeps the source language's own text when it differs from the recorded source", () => {
    const edited = [language("en", { a: "Hi" }), language("de", {}, { a: "Hello" })];
    expect(withSourceText(edited, "en")[0].file.messages).toStrictEqual({ a: "Hi" });
  });

  it("leaves the list unchanged when the source locale is not present", () => {
    expect(withSourceText(languages, "xx")).toStrictEqual(languages);
  });
});

describe("messageTotal and formatLanguageList", () => {
  it("counts distinct IDs across every language", () => {
    expect(messageTotal(languages)).toBe(3);
    expect(messageTotal([])).toBe(0);
  });

  it("aligns the tags and marks only the source language", () => {
    expect(formatLanguageList(languages, "en")).toStrictEqual([
      "en  2/3 translated (source)",
      "de  1/3 translated",
      "fr  2/3 translated",
    ]);
  });

  it("returns no lines for an empty list", () => {
    expect(formatLanguageList([], "en")).toStrictEqual([]);
  });

  it("colours the list only when given a colouring paint", () => {
    const coloured = formatLanguageList(languages, "en", undefined, createPaint(true));
    expect(coloured[0]).toContain("\u001B[");
    expect(coloured.map(stripAnsi)).toStrictEqual(formatLanguageList(languages, "en"));
  });
});

describe("formatLanguageList with a stats report", () => {
  const report: StatsReport = {
    averageCoverage: 0.75,
    locales: [
      { coverage: 0.5, locale: "de", missing: ["b"], orphanedKeys: [], outdated: [], total: 2, translated: 1 },
      { coverage: 1, locale: "fr", missing: [], orphanedKeys: ["c"], outdated: ["a"], total: 2, translated: 2 },
    ],
    registry: { active: 2, byComponent: { Button: 2 }, orphaned: 1, orphans: [], total: 3 },
  };

  it("adds the registry totals, components and per-locale coverage when given a report", () => {
    expect(formatLanguageList(languages, "en", report)).toStrictEqual([
      "Registry: 3 entries (2 active, 1 orphaned) · average coverage 75.0%",
      "By component: Button 2",
      "",
      "en  2/3 translated (source)",
      "de  1/2 translated (50.0%) · 1 missing · 0 outdated · 0 orphaned",
      "fr  2/2 translated (100.0%) · 0 missing · 1 outdated · 1 orphaned",
    ]);
  });

  it("leaves out the components and the average when there are none", () => {
    const bare: StatsReport = {
      averageCoverage: null,
      locales: [],
      registry: { active: 0, byComponent: {}, orphaned: 0, orphans: [], total: 0 },
    };
    expect(formatLanguageList([en], "en", bare)).toStrictEqual([
      "Registry: 0 entries (0 active, 0 orphaned)",
      "",
      "en  2/2 translated (source)",
    ]);
  });
});
