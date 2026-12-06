import { describe, expect, it } from "vitest";

import { colorEnabled, createPaint, plainPaint } from "../../src/cli/browse-style.js";

describe("createPaint", () => {
  it("returns the text unchanged when colour is off", () => {
    expect(createPaint(false)("title", "Hello")).toBe("Hello");
    expect(plainPaint("missing", "Hello")).toBe("Hello");
  });

  it("wraps text in the role's codes, and a nested role leaves the outer attribute on", () => {
    const paint = createPaint(true);
    expect(paint("complete", "ok")).toBe("\u001B[32mok\u001B[39m");
    expect(paint("selected", paint("missing", "x"))).toBe("\u001B[7m\u001B[3;31mx\u001B[23;39m\u001B[27m");
  });
});

describe("colorEnabled", () => {
  it("is on only for a terminal, unless NO_COLOR is set or TERM is dumb", () => {
    expect(colorEnabled(true, {})).toBeTruthy();
    expect(colorEnabled(false, {})).toBeFalsy();
    expect(colorEnabled(undefined, {})).toBeFalsy();
    expect(colorEnabled(true, { NO_COLOR: "1" })).toBeFalsy();
    expect(colorEnabled(true, { NO_COLOR: "" })).toBeTruthy();
    expect(colorEnabled(true, { TERM: "dumb" })).toBeFalsy();
  });
});
