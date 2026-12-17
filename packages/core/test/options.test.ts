import { defineConfig, validateOptions } from "../src/options.js";

describe("defineConfig", () => {
  it("returns the provided options object unchanged", () => {
    const options = { locales: ["en", "de"], sourceLocale: "en" };
    expect(defineConfig(options)).toBe(options);
  });
});

describe("validateOptions costs", () => {
  it("accepts a boolean costs option", () => {
    expect(() => validateOptions({ costs: true, locales: ["de"] })).not.toThrow();
    expect(() => validateOptions({ costs: false, locales: ["de"] })).not.toThrow();
  });

  describe("validateOptions translation instructions", () => {
    it("accepts instructions and the guidance alias", () => {
      expect(() => validateOptions({ instructions: "Use formal address", locales: ["de"] })).not.toThrow();
      expect(() => validateOptions({ guidance: "Keep brand names unchanged", locales: ["de"] })).not.toThrow();
    });

    it("rejects non-string instructions", () => {
      expect(() => validateOptions({ instructions: true, locales: ["de"] })).toThrow(/instructions: /u);
    });
  });

  it("rejects a non-boolean costs option", () => {
    expect(() => validateOptions({ costs: "yes", locales: ["de"] })).toThrow(/costs: /u);
  });
});
