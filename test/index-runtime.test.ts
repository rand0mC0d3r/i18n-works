import { createRuntimeModule } from "@i18n-works/unplugin";

import { createLocaleLoader, resolveLocale } from "../src/runtime/index.js";

describe("runtime module", () => {
  it("lists every catalogue and resolves unknown locales to the source", () => {
    const code = createRuntimeModule({ de: "/x/de.json", en: "/x/en.json" }, "en");
    expect(code).toContain('"de": () => import("/x/de.json")');
    expect(code).toContain('const sourceLocale = "en"');
    expect(code).toContain("export function lookup(id, source, values)");
    expect(code).toContain("export function t(source, values)");
  });

  it("keeps the Vite hot-update listener only when requested", () => {
    const files = { en: "/x/en.json" };
    expect(createRuntimeModule(files, "en")).toContain('import.meta.hot.on("i18n-works:update"');
    expect(createRuntimeModule(files, "en", false, false)).not.toContain("import.meta.hot");
  });
});

describe("runtime loader", () => {
  it("falls back to the fallback locale and unwraps JSON default exports", async () => {
    const load = createLocaleLoader({
      de: () => Promise.resolve({ b: "B" }),
      en: () => Promise.resolve({ default: { a: "A" } }),
    });
    await expect(load("de")).resolves.toStrictEqual({ b: "B" });
    await expect(load("fr")).resolves.toStrictEqual({ a: "A" });
  });

  it("resolves preferred languages to supported locales", () => {
    expect(resolveLocale(["de-AT"], ["en", "de", "fr"])).toBe("de");
    expect(resolveLocale(["ja"], ["en", "de"])).toBe("en");
  });
});
