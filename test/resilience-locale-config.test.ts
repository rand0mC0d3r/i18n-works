import { describe, expect, it } from "vitest";

import { createI18nWorksPlugin } from "../src/plugin.js";

describe("locale configuration", () => {
  // Stands in for vite-i18n.config.js. Validation runs in the config hook, so `configure` runs that hook.
  const i18nWorks = (options: unknown) => createI18nWorksPlugin(() => options);
  const configure = (options: unknown) => {
    const plugin = i18nWorks(options) as unknown as {
      config: (c: { root: string }, env: { command: string; mode: string }) => void;
    };
    plugin.config({ root: process.cwd() }, { command: "build", mode: "test" });
  };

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
    expect(() => plugin.configResolved({ command: "build", root: process.cwd() })).toThrow(/"fr"/);
  });

  it("rejects malformed options when the config hook runs", () => {
    expect(() => configure({ localeConcurrency: NaN, locales: ["de"] })).toThrow(/invalid options.*localeConcurrency/);
    expect(() => configure({ locales: "de" })).toThrow(/invalid options.*locales/);
    expect(() => configure({ localeConcurrency: 0, locales: ["de"] })).toThrow(/invalid options.*localeConcurrency/);
    expect(() => configure({ locales: ["de"], orphanRetentionMinutes: -1 })).toThrow(
      /invalid options.*orphanRetentionMinutes/,
    );
    expect(() => configure({ delivry: "build", locales: ["de"] })).toThrow(/invalid options.*delivry/);
    expect(() => configure({ directory: "", locales: ["en"] })).toThrow(/invalid options.*directory/);
  });

  it("accepts an explicit undefined and an infinite retention for optional options", () => {
    expect(() =>
      configure({ debug: undefined, locales: ["en"], orphanRetentionMinutes: Infinity, sourceLocale: undefined }),
    ).not.toThrow();
  });

  it("rejects locale values that are not BCP 47 tags, since they become file names", () => {
    expect(() => configure({ locales: ["../../package"] })).toThrow(/invalid options.*locales/);
    expect(() => configure({ locales: ["en"], sourceLocale: "../x" })).toThrow(/invalid options.*sourceLocale/);
    expect(() => configure({ locales: ["zh-Hant-TW", "en-US-u-ca-buddhist"] })).not.toThrow();
  });
});
