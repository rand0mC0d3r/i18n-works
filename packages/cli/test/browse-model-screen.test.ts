import { NO_INSPECTOR, renderScreen } from "../src/browse-model.js";
import type { PruneNotice } from "../src/browse-model.js";
import { createPaint, plainPaint } from "../src/browse-style.js";
import { compare, de, en, language, languages, list, stripAnsi } from "./browse-model.helpers.js";

const size = { height: 24, width: 80 };

const notice = (value: PruneNotice | undefined): string | undefined =>
  renderScreen(list(0), languages, "en", size, plainPaint, NO_INSPECTOR, value).split("\n")[1];

describe("renderScreen language list", () => {
  it("draws the language list with the cursor on the selected language and the key hints", () => {
    const lines = renderScreen(list(1), languages, "en", size)
      .split("\n")
      .map((line) => line.trimEnd());
    expect(lines[0]).toBe("Translation files: 3 languages, source en");
    expect(lines).toContain("› de  1/3 translated");
    expect(lines).toContain("  en  2/3 translated (source)");
    expect(lines.at(-1)).toContain("Enter compare");
  });

  it("draws the status of the last translation run above the key hints", () => {
    const lines = renderScreen(
      list(0),
      languages,
      "en",
      size,
      plainPaint,
      NO_INSPECTOR,
      undefined,
      undefined,
      "Translated de.",
    )
      .split("\n")
      .map((line) => line.trimEnd());
    const index = lines.indexOf("Translated de.");
    expect(index).toBeGreaterThan(-1);
    expect(index).toBeLessThan(lines.length - 1);
    expect(lines.at(-1)).toContain("t translate · f force");
  });

  it("scrolls the language list so the selected language stays visible", () => {
    const many = Array.from({ length: 30 }, (_, i) => language(`l${i}`));
    const lines = renderScreen(list(20), many, "en", { height: 10, width: 80 }).split("\n");
    expect(lines.some((line) => line.startsWith("› l20"))).toBeTruthy();
    expect(lines.some((line) => line.trimStart().startsWith("l0 "))).toBeFalsy();
  });

  it("truncates text that does not fit the width", () => {
    const wide = [language("en", { a: "x".repeat(60) }), language("de")];
    const lines = renderScreen(compare(0, 1), wide, "en", { height: 24, width: 30 }).split("\n");
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(30);
    expect(lines.some((line) => line.endsWith("…"))).toBeTruthy();
  });
});

describe("renderScreen comparison", () => {
  it("draws two files side by side with translation counts and a marker for missing text", () => {
    const text = renderScreen(compare(0, 1), languages, "en", size);
    const lines = text.split("\n");
    expect(lines[0]).toContain("en (2/3)");
    expect(lines[0]).toContain("de (1/3)");
    expect(text).toContain("Hello");
    expect(text).toContain("Hallo");
    expect(text).toContain("(missing)");
    expect(lines.at(-2)).toBe("source: Hello");
  });

  it("shows the source of the row under the cursor", () => {
    const lines = renderScreen(compare(0, 1, 1), languages, "en", size).split("\n");
    expect(lines.at(-2)).toBe("source: Bye");
  });

  it("says when the source was not recorded", () => {
    const orphan = [language("x", { q: "Q" }), en];
    const lines = renderScreen(compare(0, 1), orphan, "en", size).split("\n");
    expect(lines.at(-2)).toBe("source: (not recorded)");
  });

  it("collapses line breaks in translations", () => {
    const multi = [language("en", { a: "Line one\nLine two" }), language("de")];
    expect(renderScreen(compare(0, 1), multi, "en", size)).toContain("Line one Line two");
  });

  it("explains an empty comparison", () => {
    const empty = [language("en"), language("de")];
    const lines = renderScreen(compare(0, 1), empty, "en", size).split("\n");
    expect(lines.some((line) => line.startsWith("no messages in either file."))).toBeTruthy();
    expect(lines.at(-2)).toBe("");
  });

  it("scrolls the comparison rows so the cursor row stays visible", () => {
    const many = [language("en", Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`k${i}`, `v${i}`]))), de];
    const text = renderScreen(compare(0, 1, 25), many, "en", { height: 12, width: 80 });
    expect(text).toContain("v25");
    expect(text).not.toContain("v0 ");
  });
});

describe("renderScreen prune view", () => {
  it("shows the prune notice above the language list", () => {
    expect(notice(undefined)).toBe("");
    expect(notice({ status: "ready", summary: { orphanedEntries: 0, staleKeys: 0, unconfiguredFiles: 0 } })).toBe(
      "Prune: nothing to remove.",
    );
    expect(notice({ status: "ready", summary: { orphanedEntries: 1, staleKeys: 2, unconfiguredFiles: 1 } })).toBe(
      "Prune: 1 orphaned entry, 2 stale keys, 1 unconfigured locale file.",
    );
    expect(notice({ status: "ready", summary: { orphanedEntries: 2, staleKeys: 0, unconfiguredFiles: 0 } })).toBe(
      "Prune: 2 orphaned entries.",
    );
    expect(notice({ message: "no config", status: "unavailable" })).toBe("Prune: unavailable (no config)");
  });

  it("asks for confirmation on the prune view, with the cursor kept on the language", () => {
    const text = renderScreen({ selected: 1, view: "prune" }, languages, "en", size);
    expect(text).toContain("› de");
    expect(text.split("\n").at(-1)).toBe("y prune now · any other key cancel");
  });

  it("asks for confirmation on the force-translate view, naming the preserved base language", () => {
    const text = renderScreen({ selected: 1, view: "force-translate" }, languages, "en", size);
    expect(text).toContain("› de");
    expect(text).toContain("Wipe all translations except en and re-translate every locale?");
    expect(text.split("\n").at(-1)).toBe("y force translate · any other key cancel");
  });
});

describe("renderScreen colours", () => {
  it("colours the screens without changing their plain text, including when truncated", () => {
    const paint = createPaint(true);
    for (const state of [list(1), compare(0, 1, 1)]) {
      for (const dims of [size, { height: 8, width: 30 }]) {
        const coloured = renderScreen(state, languages, "en", dims, paint);
        expect(coloured).toContain("\u001B[");
        expect(stripAnsi(coloured)).toBe(renderScreen(state, languages, "en", dims));
      }
    }
  });

  it("marks progress, missing translations and the cursor row with their own colours", () => {
    const paint = createPaint(true);
    expect(renderScreen(list(0), languages, "en", size, paint)).toContain("\u001B[33m2/3\u001B[39m");
    const text = renderScreen(compare(0, 1, 1), languages, "en", size, paint);
    expect(text).toContain("\u001B[3;31m(missing)\u001B[23;39m");
    expect(text).toContain("\u001B[7m");
  });
});
