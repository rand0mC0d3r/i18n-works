import { createLocaleLoader, resolveLocale, unwrapDefault } from "../src/loader.js";

describe("resolveLocale", () => {
  it("matches an exact locale case-insensitively", () => {
    expect(resolveLocale(["pt-br"], ["en", "pt-BR"])).toBe("pt-BR");
  });

  it("prefers an exact match over a language match from the same list entry", () => {
    expect(resolveLocale(["en-US"], ["en", "en-US"])).toBe("en-US");
  });

  it("uses the first preferred language that has a supported match", () => {
    expect(resolveLocale(["ja", "fr-CA"], ["en", "fr"])).toBe("fr");
  });

  it("falls back to the given fallback when nothing matches", () => {
    expect(resolveLocale([], ["de"], "de")).toBe("de");
    expect(resolveLocale(["zh"], ["de"], "de")).toBe("de");
  });
});

describe("createLocaleLoader", () => {
  it("loads a catalogue once and serves later requests from the cache", async () => {
    const loader = vi.fn<() => Promise<{ default: Record<string, string> }>>(() =>
      Promise.resolve({ default: { a: "A" } }),
    );
    const load = createLocaleLoader({ en: loader });
    await expect(load("en")).resolves.toStrictEqual({ a: "A" });
    await expect(load("en")).resolves.toStrictEqual({ a: "A" });
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("returns module objects that have no default export as they are", async () => {
    const load = createLocaleLoader({
      en: () => Promise.resolve({ hello: "Hello" }),
    });
    await expect(load("en")).resolves.toStrictEqual({ hello: "Hello" });
  });

  it("rejects when neither the locale nor the fallback has a loader", async () => {
    const load = createLocaleLoader({ de: () => Promise.resolve({ default: {} }) }, "en");
    await expect(load("en")).rejects.toThrow('No catalogue loader for locale "en"');
  });

  it("does not cache a failed load, so the next request tries again", async () => {
    const loader = vi
      .fn<() => Promise<{ default: Record<string, string> }>>()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ default: { a: "A" } });
    const load = createLocaleLoader({ en: loader });
    await expect(load("en")).rejects.toThrow("network");
    await expect(load("en")).resolves.toStrictEqual({ a: "A" });
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it("serves a primed catalogue without calling the loader", async () => {
    const loader = vi.fn<() => Promise<{ default: Record<string, string> }>>(() =>
      Promise.resolve({ default: { a: "old" } }),
    );
    const load = createLocaleLoader({ de: loader });
    load.prime("de", { a: "new" });
    await expect(load("de")).resolves.toStrictEqual({ a: "new" });
    expect(loader).not.toHaveBeenCalled();
  });
});

describe("createLocaleLoader fallbacks and priming", () => {
  it("loads the fallback catalogue when the requested locale has no loader", async () => {
    const load = createLocaleLoader({ en: () => Promise.resolve({ default: { a: "Fallback" } }) }, "en");
    await expect(load("fr")).resolves.toStrictEqual({ a: "Fallback" });
  });

  it("keeps a primed catalogue if an earlier in-flight load later fails", async () => {
    let rejectLoad: ((reason: Error) => void) | undefined;
    const loader = vi.fn<() => Promise<{ default: Record<string, string> }>>(
      () =>
        new Promise((_resolve, reject) => {
          rejectLoad = reject;
        }),
    );
    const load = createLocaleLoader({ de: loader });
    const pending = load("de");
    load.prime("de", { a: "Primed" });
    rejectLoad?.(new Error("stale failure"));
    await expect(pending).rejects.toThrow("stale failure");
    await expect(load("de")).resolves.toStrictEqual({ a: "Primed" });
    expect(loader).toHaveBeenCalledTimes(1);
  });
});

describe("unwrapDefault", () => {
  it("returns a module's default export when present and the module object otherwise", () => {
    expect(unwrapDefault({ default: { a: "A" } })).toStrictEqual({ a: "A" });
    expect(unwrapDefault({ a: "A" })).toStrictEqual({ a: "A" });
  });
});

describe("createLocaleLoader cache bounds", () => {
  it("evicts primed catalogue entries in an LRU cache", async () => {
    const loaders = Object.fromEntries(
      Array.from({ length: 501 }, (_, index) => [
        `locale-${index}`,
        (): Promise<{ default: Record<string, string> }> => Promise.resolve({ default: { locale: `locale-${index}` } }),
      ]),
    );
    const load = createLocaleLoader(loaders);
    for (let index = 0; index < 501; index++) load.prime(`locale-${index}`, { index: String(index) });
    await expect(load("locale-0")).resolves.toStrictEqual({ locale: "locale-0" });
  });
});
