import { describe, expect, it } from "vitest";

import {
  array,
  boolean,
  literal,
  narrow,
  number,
  object,
  optional,
  record,
  safeParse,
  string,
  union,
} from "../src/validator.js";

describe("primitive checks", () => {
  it("rejects NaN and Infinity as numbers", () => {
    expect(safeParse(number, 0).ok).toBe(true);
    expect(safeParse(number, NaN).ok).toBe(false);
    expect(safeParse(number, Infinity).ok).toBe(false);
  });

  it("accepts arrays and functions as records, but not null or primitives", () => {
    expect(safeParse(record, []).ok).toBe(true);
    expect(safeParse(record, () => undefined).ok).toBe(true);
    expect(safeParse(record, null).ok).toBe(false);
    expect(safeParse(record, "x").ok).toBe(false);
  });

  it("compares literals strictly, so the registry version must be the number 1", () => {
    expect(safeParse(literal(1), 1).ok).toBe(true);
    expect(safeParse(literal(1), "1").ok).toBe(false);
  });
});

describe("object keys", () => {
  const shape = object({ name: string, nickname: optional(string) });

  it("accepts an absent optional key but rejects an explicit undefined for a plain schema", () => {
    expect(safeParse(shape, { name: "a" })).toEqual({ ok: true, value: { name: "a" } });
    expect(safeParse(shape, { name: "a", nickname: undefined }).ok).toBe(false);
  });

  it("reports a missing required key at its own path", () => {
    expect(safeParse(shape, {})).toEqual({ issues: [{ message: "is required", path: ["name"] }], ok: false });
  });

  it("drops unknown keys by default and reports them when rejecting", () => {
    expect(safeParse(shape, { extra: 1, name: "a" })).toEqual({ ok: true, value: { name: "a" } });
    const strict = object({ name: string }, "reject");
    expect(safeParse(strict, { extra: 1, name: "a" })).toEqual({
      issues: [{ message: "is not a known key", path: ["extra"] }],
      ok: false,
    });
  });

  it("collects every issue, each with its full path", () => {
    const nested = object({
      items: array(object({ count: number, id: string })),
    });
    const result = safeParse(nested, {
      items: [
        { count: NaN, id: "a" },
        { count: 1, id: 3 },
      ],
    });
    expect(result).toEqual({
      issues: [
        { message: "must be a finite number", path: ["items", 0, "count"] },
        { message: "must be a string", path: ["items", 1, "id"] },
      ],
      ok: false,
    });
  });
});

describe("arrays, unions and refinements", () => {
  it("rejects an empty array only when non-empty is requested", () => {
    expect(safeParse(array(string), []).ok).toBe(true);
    expect(safeParse(array(string, { nonEmpty: true }), []).ok).toBe(false);
  });

  it("describes the accepted alternatives when a union fails", () => {
    const schema = union(literal("build"), literal("runtime"));
    expect(safeParse(schema, "watch")).toEqual({
      issues: [{ message: 'must be "build" or "runtime"', path: [] }],
      ok: false,
    });
  });

  it("applies the refinement only after the base check passes", () => {
    const positive = narrow(number, (value) => value > 0, "a positive number");
    expect(safeParse(positive, 2).ok).toBe(true);
    expect(safeParse(positive, -2)).toEqual({
      issues: [{ message: "must be a positive number", path: [] }],
      ok: false,
    });
    expect(safeParse(positive, "2").ok).toBe(false);
  });

  it("accepts a boolean-or-undefined value when undefined is listed explicitly", () => {
    const flag = union(boolean, literal(undefined));
    expect(safeParse(flag, undefined).ok).toBe(true);
    expect(safeParse(flag, true).ok).toBe(true);
    expect(safeParse(flag, "yes").ok).toBe(false);
  });
});
