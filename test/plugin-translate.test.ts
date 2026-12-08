import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { TranslationProvider } from "@i18n-works/core";

import { PartialTranslationError } from "../src/index.js";
import {
  context,
  fakeProvider,
  i18nWorks,
  IMPORT,
  ONE_SAVE,
  readJson,
  SOURCE,
  TWO_SAVES,
  usePluginFixture,
} from "./plugin.helpers.js";
import type { Hooks, LocaleFile } from "./plugin.helpers.js";

describe("i18nWorks plugin locale selection", () => {
  const fixture = usePluginFixture();
  const { localeFile, srcFile, start } = fixture;

  it("only translates the explicitly selected locale when building one locale", async () => {
    await writeFile(srcFile(), SOURCE);
    const provider = fakeProvider();
    const hooks = start({ locale: "fr", locales: ["en", "de", "fr"], provider });
    await hooks.buildStart.call(context());
    expect(existsSync(localeFile("fr"))).toBeTruthy();
    expect(existsSync(localeFile("de"))).toBeFalsy();
    expect(provider.calls).toHaveLength(1);
  });

  it("honours the I18N_WORKS_LOCALE environment variable as the selected locale", async () => {
    await writeFile(srcFile(), SOURCE);
    process.env["I18N_WORKS_LOCALE"] = "de";
    const hooks = start({ locales: ["en", "de", "fr"], provider: fakeProvider() });
    await hooks.buildStart.call(context());
    expect(existsSync(localeFile("de"))).toBeTruthy();
    expect(existsSync(localeFile("fr"))).toBeFalsy();
  });

  it("rejects a selected locale that is not in the configured list", () => {
    process.env["I18N_WORKS_LOCALE"] = "xx";
    const plugin = i18nWorks({ locales: ["en", "de"] }) as unknown as Hooks;
    plugin.config({ root: fixture.root }, { command: "build", mode: "test" });
    expect(() =>
      plugin.configResolved({
        build: { sourcemap: false },
        command: "build",
        logger: fixture.logger,
        root: fixture.root,
      }),
    ).toThrow(/"xx" is not one of the configured locales/u);
  });
});

describe("i18nWorks plugin untranslated messages", () => {
  const fixture = usePluginFixture();
  const { localeFile, srcFile, start } = fixture;

  it("fails the build when a locale needs translation but no provider is configured and failOnMissingProvider is set", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ failOnMissingProvider: true, locales: ["en", "de"] });
    await expect(hooks.buildStart.call(context())).rejects.toThrow(/Missing 2 de translations/u);
  });

  it("reports untranslated messages as information when no provider is configured", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"] });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    expect(ctx.info).toHaveBeenCalledWith(expect.stringMatching(/2 de messages have no translation/u));
    expect(ctx.warn).not.toHaveBeenCalled();
  });

  it("warns about untranslated messages when a provider is configured but returned nothing", async () => {
    await writeFile(srcFile(), SOURCE);
    const silent: TranslationProvider = { translate: () => Promise.resolve({}) };
    const hooks = start({ locales: ["en", "de"], provider: silent });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    expect(ctx.warn).toHaveBeenCalledWith(expect.stringMatching(/2 de messages have no translation/u));
  });

  it("throws the first locale failure and warns about the others, keeping the previous file", async () => {
    await writeFile(srcFile(), SOURCE);
    const failing: TranslationProvider = {
      translate: () => Promise.reject(new Error("boom")),
    };
    const hooks = start({ locales: ["en", "de", "fr"], provider: failing });
    const ctx = context();
    await expect(hooks.buildStart.call(ctx)).rejects.toThrow("boom");
    expect(ctx.warn).toHaveBeenCalledWith(expect.stringMatching(/fr translation failed: boom/u));
    expect(existsSync(localeFile("de"))).toBeFalsy();
  });
});

describe("i18nWorks plugin batch and ambiguity failures", () => {
  const fixture = usePluginFixture();
  const { localeFile, srcFile, start } = fixture;

  it("warns about failed batches but still writes the translations that succeeded", async () => {
    await writeFile(srcFile(), SOURCE);
    const partial: TranslationProvider = {
      translate: ({ messages }) =>
        Promise.reject(
          new PartialTranslationError("1 messages failed to translate: busy", { [messages[0].id]: "Speichern" }, 1),
        ),
    };
    const hooks = start({ locales: ["en", "de"], provider: partial });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    expect(ctx.warn).toHaveBeenCalledWith(
      expect.stringMatching(/1 de translation batches failed \(1 messages failed to translate: busy\)/u),
    );
    const file = await readJson<LocaleFile>(localeFile("de"));
    expect(Object.values(file.messages)).toContain("Speichern");
  });

  it("warns about a duplicated text whose occurrence count changed, and fails when onAmbiguous is error", async () => {
    await writeFile(srcFile(), TWO_SAVES);
    await start({ locales: ["en", "de"], provider: fakeProvider() }).buildStart.call(context());

    await writeFile(srcFile(), ONE_SAVE);
    const warned = context();
    await start({ locales: ["en", "de"], provider: fakeProvider() }).buildStart.call(warned);
    expect(warned.warn).toHaveBeenCalledWith(expect.stringMatching(/duplicated texts changed occurrence count/u));

    await writeFile(srcFile(), TWO_SAVES);
    await start({ locales: ["en", "de"], provider: fakeProvider() }).buildStart.call(context());

    await writeFile(srcFile(), ONE_SAVE);
    const strict = context();
    await expect(
      start({ locales: ["en", "de"], onAmbiguous: "error", provider: fakeProvider() }).buildStart.call(strict),
    ).rejects.toThrow(/duplicated texts changed occurrence count/u);
  });
});

describe("i18nWorks plugin orphan removal", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("removes orphans past their retention period and logs the removals in debug mode", async () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    await writeFile(
      srcFile(),
      `${IMPORT}export function App() { return <div><p>{t("Keep")}</p><p>{t("Remove me")}</p></div>; }\n`,
    );
    await start({ locales: ["en", "de"], orphanRetentionMinutes: 0, provider: fakeProvider() }).buildStart.call(
      context(),
    );

    await writeFile(srcFile(), `${IMPORT}export function App() { return <div><p>{t("Keep")}</p></div>; }\n`);
    const ctx = context();
    await start({
      debug: true,
      locales: ["en", "de"],
      orphanRetentionMinutes: 0,
      provider: fakeProvider(),
    }).buildStart.call(ctx);
    expect(ctx.info).toHaveBeenCalledWith("i18n-works: removed 1 registry entries no longer in the source.");
    const logged = log.mock.calls.map((call) => String(call[0]));
    expect(logged.filter((line) => line.includes("removed"))).toContainEqual(expect.stringContaining('"Remove me"'));
    const registry = await readJson<{ entries: Record<string, { source: string }> }>(
      path.join(fixture.root, ".i18n-works/registry.json"),
    );
    expect(Object.values(registry.entries).map((e) => e.source)).toStrictEqual(["Keep"]);
  });
});

describe("i18nWorks plugin costs and catalogues", () => {
  const fixture = usePluginFixture();
  const { localeFile, srcFile, start } = fixture;

  it("logs translation costs through the plugin when costs is enabled", async () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    await writeFile(srcFile(), SOURCE);
    await start({ costs: true, locales: ["en", "de"], provider: fakeProvider() }).buildStart.call(context());

    const logged = log.mock.calls.map((call) => String(call[0]));
    expect(logged.filter((line) => line.includes("costs]"))).toContainEqual(
      expect.stringContaining("provider reported no usage"),
    );
  });

  it("does not log translation costs by default", async () => {
    const log = vi.spyOn(console, "log").mockReturnValue(undefined);
    await writeFile(srcFile(), SOURCE);
    await start({ locales: ["en", "de"], provider: fakeProvider() }).buildStart.call(context());

    expect(log.mock.calls.map((call) => String(call[0])).some((line) => line.includes("costs]"))).toBeFalsy();
  });

  it("deletes the legacy <locale>.sources.json sidecar files", async () => {
    await writeFile(srcFile(), SOURCE);
    await mkdir(path.join(fixture.root, ".i18n-works/locales"), { recursive: true });
    await writeFile(path.join(fixture.root, ".i18n-works/locales/de.sources.json"), "{}");
    await start({ locales: ["en", "de"], provider: fakeProvider() }).buildStart.call(context());
    expect(existsSync(path.join(fixture.root, ".i18n-works/locales/de.sources.json"))).toBeFalsy();
  });

  it("writes the source-locale catalogue alongside the translations", async () => {
    await writeFile(srcFile(), SOURCE);
    await start({ locales: ["en", "de"], provider: fakeProvider() }).buildStart.call(context());
    const source = await readJson<LocaleFile>(localeFile("en"));
    expect(Object.values(source.messages)).toStrictEqual(["Save the file", "Save"]);
  });
});
