import { writeFile } from "node:fs/promises";
import path from "node:path";

import { RUNTIME_MODULE } from "@i18n-works/compiler";

import { context, fakeProvider, IMPORT, SOURCE, usePluginFixture } from "./plugin.helpers.js";

describe("i18nWorks plugin build output", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("bakes the translated text into the source on transform in build mode", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locale: "de", locales: ["en", "de"], provider: fakeProvider() });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    const result = await hooks.transform.call(ctx, SOURCE, srcFile());
    expect(result?.code).toContain('"DE:Save the file"');
    expect(result?.code).toContain('"DE:Save"');
    expect(result?.code).not.toContain("__i18nWorksT(");
  });

  it("skips the source map in build mode when sourcemaps are off", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locale: "de", locales: ["en", "de"], provider: fakeProvider() });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    const result = await hooks.transform.call(ctx, SOURCE, srcFile());
    expect(result?.code).toContain('"DE:Save"');
    expect(result?.map).toBeNull();
  });

  it("keeps the source map in build mode when sourcemaps are on", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locale: "de", locales: ["en", "de"], provider: fakeProvider() }, "build", true);
    const ctx = context();
    await hooks.buildStart.call(ctx);
    const result = await hooks.transform.call(ctx, SOURCE, srcFile());
    expect(result?.map).not.toBeNull();
  });

  it("keeps the source map in serve mode even when sourcemaps are off", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() }, "serve", false);
    const ctx = context();
    await hooks.buildStart.call(ctx);
    const result = await hooks.transform.call(ctx, SOURCE, srcFile());
    expect(result?.map).not.toBeNull();
  });
});

describe("i18nWorks plugin watch files", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("watches every catalogue and the options file at build start, so an edit triggers a rebuild", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    expect(ctx.addWatchFile).toHaveBeenCalledWith(fixture.localeFile("en"));
    expect(ctx.addWatchFile).toHaveBeenCalledWith(fixture.localeFile("de"));
    expect(ctx.addWatchFile).toHaveBeenCalledWith(path.join(fixture.root, "i18n-works.config.js"));
  });

  it("still watches the catalogues when the sync fails", async () => {
    await writeFile(srcFile(), SOURCE);
    const provider = { translate: vi.fn<() => Promise<never>>(() => Promise.reject(new Error("offline"))) };
    const hooks = start({ locales: ["en", "de"], provider });
    const ctx = context();
    await expect(hooks.buildStart.call(ctx)).rejects.toThrow(/offline/u);
    expect(ctx.addWatchFile).toHaveBeenCalledWith(fixture.localeFile("de"));
  });

  it("registers the catalogues again on each transform, which is where esbuild collects watch files", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    ctx.addWatchFile.mockClear();
    await hooks.transform.call(ctx, SOURCE, srcFile());
    expect(ctx.addWatchFile).toHaveBeenCalledWith(fixture.localeFile("de"));
  });
});

describe("i18nWorks plugin transform results", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("returns null from transform for an indexed file with no messages", async () => {
    await writeFile(srcFile(), SOURCE);
    const plain = path.join(fixture.root, "src", "plain.tsx");
    await writeFile(plain, "export const answer = 42;\n");
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    await expect(hooks.transform.call(ctx, "export const answer = 42;\n", plain)).resolves.toBeNull();
  });

  it("uses the source text in serve mode, even when another locale is selected", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locale: "de", locales: ["en", "de"], provider: fakeProvider() }, "serve");
    const ctx = context();
    await hooks.buildStart.call(ctx);
    const result = await hooks.transform.call(ctx, SOURCE, srcFile());
    expect(result?.code).toContain('"Save the file"');
    expect(result?.code).not.toContain("DE:");
  });

  it("emits runtime lookups that import the virtual module in runtime delivery", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ delivery: "runtime", locales: ["en", "de"], provider: fakeProvider() });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    const result = await hooks.transform.call(ctx, SOURCE, srcFile());
    expect(result?.code).toContain(`from "${RUNTIME_MODULE}"`);
    expect(result?.code).toContain('__i18nWorksT("');
  });
});

describe("i18nWorks plugin runtime and unindexed files", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("persists the locale and reloads on switch only when module-scope messages exist in runtime delivery", async () => {
    await writeFile(srcFile(), `${IMPORT}const title = t("Save");\nexport const App = () => title;\n`);
    const hooks = start({ delivery: "runtime", locales: ["en", "de"], provider: fakeProvider() });
    await hooks.buildStart.call(context());
    expect(hooks.load(`\0${RUNTIME_MODULE}`)).toContain("location.reload()");

    await writeFile(srcFile(), SOURCE);
    const componentOnly = start({ delivery: "runtime", locales: ["en", "de"], provider: fakeProvider() });
    await componentOnly.buildStart.call(context());
    expect(componentOnly.load(`\0${RUNTIME_MODULE}`)).not.toContain("location.reload()");
  });

  it("serves the Vite hot-update listener only from the dev server, not in builds", async () => {
    const dev = start({ delivery: "runtime", locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await dev.buildStart.call(context());
    expect(dev.load(`\0${RUNTIME_MODULE}`)).toContain("import.meta.hot");

    const build = start({ delivery: "runtime", locales: ["en", "de"], provider: fakeProvider() });
    await build.buildStart.call(context());
    expect(build.load(`\0${RUNTIME_MODULE}`)).not.toContain("import.meta.hot");
  });

  it("returns null from transform for files that are not indexed", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    await expect(
      hooks.transform.call(ctx, "const a = 1;", path.join(fixture.root, "src", "other.css")),
    ).resolves.toBeNull();
  });

  it("strips query strings from the module id when looking up indexed files", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locale: "de", locales: ["en", "de"], provider: fakeProvider() });
    const ctx = context();
    await hooks.buildStart.call(ctx);
    const result = await hooks.transform.call(ctx, SOURCE, `${srcFile()}?v=1`);
    expect(result?.code).toContain('"DE:Save"');
  });
});

describe("i18nWorks plugin edits and the runtime module", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("re-indexes a file that changed after the last build before transforming it", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locale: "de", locales: ["en", "de"], provider: fakeProvider() });
    const ctx = context();
    await hooks.buildStart.call(ctx);

    const changed = SOURCE.replace("Save the file", "Save the document");
    await writeFile(srcFile(), changed);
    const result = await hooks.transform.call(ctx, changed, srcFile());
    expect(result?.code).toContain('"DE:Save the document"');
    expect(ctx.warn).not.toHaveBeenCalled();
  });

  it("leaves a file untranslated and warns once when its code differs from the disk", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() });
    const ctx = context();
    await hooks.buildStart.call(ctx);

    const unsaved = SOURCE.replace("Save the file", "Unsaved text");
    await expect(hooks.transform.call(ctx, unsaved, srcFile())).resolves.toBeNull();
    await expect(hooks.transform.call(ctx, unsaved, srcFile())).resolves.toBeNull();
    expect(ctx.warn).toHaveBeenCalledTimes(1);
    expect(ctx.warn.mock.calls[0][0]).toMatch(/changed while it was being indexed/u);
  });

  it("resolves and loads the virtual runtime module listing every catalogue", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() });
    await hooks.buildStart.call(context());
    expect(hooks.resolveId(RUNTIME_MODULE)).toBe(`\0${RUNTIME_MODULE}`);
    expect(hooks.resolveId("./other")).toBeUndefined();
    expect(hooks.load(`\0${RUNTIME_MODULE}`)).toContain(`"de": () => import(`);
    expect(hooks.load("./other")).toBeUndefined();
  });
});
