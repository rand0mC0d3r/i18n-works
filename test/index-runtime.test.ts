import { describe, expect, it } from "vitest";

import { createLocaleLoader, resolveLocale } from "../src/runtime/index.js";
import { createRuntimeModule } from "../src/virtual/runtime.js";

describe("runtime module", () => {
  it("lists every catalogue and resolves unknown locales to the source", () => {
    const code = createRuntimeModule({ de: "/x/de.json", en: "/x/en.json" }, "en");
    expect(code).toContain('"de": () => import("/x/de.json")');
    expect(code).toContain('const sourceLocale = "en"');
    expect(code).toContain("export function lookup(id, source, values)");
    expect(code).toContain("export function t(source, values)");
  });
});

describe("runtime loader", () => {
  it("falls back to the fallback locale and unwraps JSON default exports", async () => {
    const load = createLocaleLoader({
      de: () => Promise.resolve({ b: "B" }),
      en: () => Promise.resolve({ default: { a: "A" } }),
    });
    expect(await load("de")).toStrictEqual({ b: "B" });
    expect(await load("fr")).toStrictEqual({ a: "A" });
  });

  it("resolves preferred languages to supported locales", () => {
    expect(resolveLocale(["de-AT"], ["en", "de", "fr"])).toBe("de");
    expect(resolveLocale(["ja"], ["en", "de"])).toBe("en");
  });
});
