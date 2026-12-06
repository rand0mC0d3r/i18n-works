import path from "node:path";

import { NO_INSPECTOR, renderScreen } from "../../src/cli/browse-model.js";
import type { Inspector } from "../../src/cli/browse-model.js";
import { createPaint, plainPaint } from "../../src/cli/browse-style.js";
import type { RegistryEntry } from "../../src/types.js";
import { compare, language, languages, stripAnsi } from "./browse-model.helpers.js";

const inspectorWith = (entry: RegistryEntry | undefined, text: string | undefined): Inspector => ({
  entry: () => entry,
  readSource: () => text,
});

const size = { height: 24, width: 80 };
const sourceText = "const a = 1;\nconst b = 2;\nconst c = 3;\n";
const pageFile = path.join(import.meta.dirname, "page.ts");
const entryAt = (start: number | string, extra: Partial<RegistryEntry> = {}): RegistryEntry => ({
  component: "Page",
  fingerprint: "f",
  firstSeen: "2024-01-02T10:00:00.000Z",
  id: "a",
  lastSeen: "2024-03-04T10:00:00.000Z",
  location: `${pageFile}:${start}`,
  source: "Hello",
  status: "active",
  ...extra,
});
const pageInspector = inspectorWith(entryAt(13), sourceText);
const screen = (inspector: Inspector, dims = size, paint = plainPaint, all = languages): string =>
  renderScreen(compare(0, 1), all, "en", dims, paint, inspector);

describe("details pane", () => {
  it("shows the registry facts of the selected message and the file it sits in", () => {
    const text = screen(inspectorWith(entryAt(13, { autoPlural: true, hint: "Use the count" }), sourceText));
    expect(text.split("\n")[0]).toContain("Details");
    expect(text).toMatch(/component +Page/u);
    expect(text).toMatch(/status +active/u);
    expect(text).toMatch(/first seen +2024-01-02/u);
    expect(text).toMatch(/last seen +2024-03-04/u);
    expect(text).toMatch(/hint +Use the count/u);
    expect(text).toMatch(/plural +automatic/u);
    expect(text).toMatch(/file +\S*page\.ts/u);
    expect(text).toMatch(/line +2/u);
  });

  it("previews the source with the line the message sits on numbered and marked", () => {
    const lines = screen(pageInspector).split("\n");
    expect(lines.some((line) => line.includes("  1 const a = 1;"))).toBeTruthy();
    expect(lines.some((line) => line.includes("› 2 const b = 2;"))).toBeTruthy();
  });

  it("keeps the target line inside a window of a long source file", () => {
    const long = Array.from({ length: 50 }, (_, i) => `line ${i + 1}`).join("\n");
    const lines = screen(inspectorWith(entryAt(long.indexOf("line 40")), long)).split("\n");
    expect(lines.some((line) => line.includes("› 40 line 40"))).toBeTruthy();
  });

  it("marks the target line in the focus colour without changing the plain text", () => {
    const coloured = screen(pageInspector, size, createPaint(true));
    expect(coloured).toContain("\u001B[1;33m");
    expect(stripAnsi(coloured)).toBe(screen(pageInspector));
  });
});

describe("details pane fallbacks", () => {
  it("says when the registry does not list the message", () => {
    expect(screen(NO_INSPECTOR)).toContain("(not in the registry)");
  });

  it("says when the source file cannot be read", () => {
    const text = screen(inspectorWith(entryAt(13), undefined));
    expect(text).toContain("(source file cannot be read)");
    expect(text).toMatch(/line +unknown/u);
  });

  it.each([9999, -1, Number.NaN])("says when the recorded location %s is not inside the file", (start) => {
    expect(screen(inspectorWith(entryAt(start), sourceText))).toContain("(the file is shorter");
  });

  it("hides the pane when the terminal is too narrow to fit it beside both columns", () => {
    const text = screen(pageInspector, { height: 24, width: 50 });
    expect(text).not.toContain("Details");
    expect(text).not.toContain("preview");
  });

  it("says so when the comparison has no message to show", () => {
    const empty = [language("en"), language("de")];
    expect(screen(pageInspector, size, plainPaint, empty)).toContain("No message selected.");
  });

  it("hides the pane when the preview is off and gives the translation columns the full width", () => {
    const text = renderScreen(compare(0, 1, 0, false), languages, "en", size, plainPaint, pageInspector);
    expect(text).not.toContain("Details");
    expect(text).not.toContain("preview");
    expect(text.split("\n")[0].indexOf("│")).toBe(40);
  });

  it("offers the preview toggle in the key hints", () => {
    const wide = { height: 24, width: 120 };
    expect(screen(pageInspector, wide).split("\n").at(-1)).toContain("p toggle preview");
  });
});
