import { describe, expect, it } from "vitest";

import { createI18nWorksPlugin } from "../src/plugin.js";

// Stands in for vite-i18n.config.js. Validation runs in the config hook, so `configure` runs that hook.
const i18nWorks = (options: unknown): ReturnType<typeof createI18nWorksPlugin> => createI18nWorksPlugin(() => options);
const configure = (options: unknown): void => {
  const plugin = i18nWorks(options) as unknown as {
    config: (c: { root: string }, env: { command: string; mode: string }) => void;
  };
  plugin.config({ root: process.cwd() }, { command: "build", mode: "test" });
};

describe("locale configuration", () => {
  it("rejects a locale that is not configured", () => {
    const plugin = i18nWorks({
      locale: "fr",
      locales: ["en", "de"],
      provider: { translate: () => Promise.resolve({}) },
    }) as unknown as {
      config: (c: { root: string }, env: { command: string; mode: string }) => void;
      configResolved: (c: { command: string; root: string }) => void;
    };
    plugin.config({ root: process.cwd() }, { command: "build", mode: "test" });
    expect(() => plugin.configResolved({ command: "build", root: process.cwd() })).toThrow(/"fr"/u);
  });

  it("rejects malformed options when the config hook runs", () => {
    expect(() => configure({ localeConcurrency: NaN, locales: ["de"] })).toThrow(/invalid options.*localeConcurrency/u);
    expect(() => configure({ locales: "de" })).toThrow(/invalid options.*locales/u);
    expect(() => configure({ localeConcurrency: 0, locales: ["de"] })).toThrow(/invalid options.*localeConcurrency/u);
    expect(() => configure({ locales: ["de"], orphanRetentionMinutes: -1 })).toThrow(
      /invalid options.*orphanRetentionMinutes/u,
    );
    expect(() => configure({ delivry: "build", locales: ["de"] })).toThrow(/invalid options.*delivry/u);
    expect(() => configure({ directory: "", locales: ["en"] })).toThrow(/invalid options.*directory/u);
  });

  it("accepts an explicit undefined and an infinite retention for optional options", () => {
    expect(() =>
      configure({ debug: undefined, locales: ["en"], orphanRetentionMinutes: Infinity, sourceLocale: undefined }),
    ).not.toThrow();
  });

  it("rejects locale values that are not BCP 47 tags, since they become file names", () => {
    expect(() => configure({ locales: ["../../package"] })).toThrow(/invalid options.*locales/u);
    expect(() => configure({ locales: ["en"], sourceLocale: "../x" })).toThrow(/invalid options.*sourceLocale/u);
    expect(() => configure({ locales: ["zh-Hant-TW", "en-US-u-ca-buddhist"] })).not.toThrow();
  });
});
