import { createI18nWorksUnplugin } from "@i18n-works/unplugin";
import type { Plugin } from "vite";

// Stands in for i18n-works.config.js. Validation runs in the config hook, so `configure` runs that hook.
const i18nWorks = (options: unknown): Plugin => createI18nWorksUnplugin(() => options).vite();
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
      configResolved: (c: { build: { sourcemap: boolean }; command: string; root: string }) => void;
    };
    plugin.config({ root: process.cwd() }, { command: "build", mode: "test" });
    expect(() => plugin.configResolved({ build: { sourcemap: false }, command: "build", root: process.cwd() })).toThrow(
      /"fr"/u,
    );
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
