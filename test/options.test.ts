import { describe, expect, it } from "vitest";

import { validateOptions } from "../src/options.js";

describe("validateOptions costs", () => {
  it("accepts a boolean costs option", () => {
    expect(() => validateOptions({ costs: true, locales: ["de"] })).not.toThrow();
    expect(() => validateOptions({ costs: false, locales: ["de"] })).not.toThrow();
  });

  it("rejects a non-boolean costs option", () => {
    expect(() => validateOptions({ costs: "yes", locales: ["de"] })).toThrow(/costs: /u);
  });
});
