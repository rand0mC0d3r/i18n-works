import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { RUNTIME_MODULE } from "@i18n-works/compiler";
import type { TranslationProvider } from "@i18n-works/core";

import { context, fakeProvider, IMPORT, SOURCE, usePluginFixture } from "./plugin.helpers.js";
import type { FakeServer } from "./plugin.helpers.js";

function server(): FakeServer {
  const handlers: Record<string, (file: string) => void> = {};
  return {
    handlers,
    moduleGraph: {
      getModuleById: vi.fn<(id: string) => unknown>(() => ({ id: "runtime" })),
      invalidateModule: vi.fn<(module: unknown) => void>(),
    },
    watcher: {
      on: (event, handler): void => {
        handlers[event] = handler;
      },
    },
    ws: { send: vi.fn<(payload: unknown) => void>() },
  };
}

describe("i18nWorks plugin dev server config", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("restarts the dev server when i18n-works.config.js changes, and ignores other files", () => {
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() }, "serve");
    const restart = vi.fn<() => Promise<void>>(() => Promise.resolve());
    const dev = { ...server(), restart };
    hooks.configureServer(dev);

    dev.handlers["change"](srcFile());
    expect(restart).not.toHaveBeenCalled();

    dev.handlers["change"](path.join(fixture.root, "i18n-works.config.js"));
    expect(restart).toHaveBeenCalledTimes(1);
  });

  it("logs an error when the dev server cannot restart after the options file changes", async () => {
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() }, "serve");
    const restart = vi.fn<() => Promise<void>>(() => Promise.reject(new Error("port in use")));
    const dev = { ...server(), restart };
    hooks.configureServer(dev);

    dev.handlers["change"](path.join(fixture.root, "i18n-works.config.js"));
    await vi.waitFor(() =>
      expect(fixture.logger.error).toHaveBeenCalledWith(
        expect.stringContaining("could not restart after i18n-works.config.js"),
      ),
    );
    expect(fixture.logger.error).toHaveBeenCalledWith(expect.stringContaining("port in use"));
  });
});

describe("i18nWorks plugin dev server file watching", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("pushes fresh catalogues after a source file is added", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    const dev = server();
    hooks.configureServer(dev);

    await writeFile(srcFile("New.tsx"), `${IMPORT}export function New() { return <p>{t("Hello")}</p>; }\n`);
    dev.handlers["add"](srcFile("New.tsx"));
    await vi.waitFor(() =>
      expect(dev.ws.send).toHaveBeenCalledWith(expect.objectContaining({ event: "i18n-works:update", type: "custom" })),
    );
  });

  it("ignores added files that are not source candidates", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    const dev = server();
    hooks.configureServer(dev);
    dev.handlers["add"](path.join(fixture.root, "src", "styles.css"));
    dev.handlers["add"](path.join(fixture.root, "src", "App.test.tsx"));
    await new Promise((resolve) => {
      setTimeout(resolve, 250);
    });
    expect(dev.ws.send).not.toHaveBeenCalled();
  });

  it("accepts added files matched by custom include globs", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ include: ["src/**/*.page"], locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    const dev = server();
    hooks.configureServer(dev);
    await writeFile(srcFile("hello.page"), `${IMPORT}export const message = t("Hello custom");\n`);
    dev.handlers["add"](srcFile("hello.page"));
    await vi.waitFor(() =>
      expect(dev.ws.send).toHaveBeenCalledWith(expect.objectContaining({ event: "i18n-works:update", type: "custom" })),
    );
  });
});

describe("i18nWorks plugin dev server removals and teardown", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("re-indexes when an indexed source file is removed but not when an unknown file is", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    const dev = server();
    hooks.configureServer(dev);

    dev.handlers["unlink"](path.join(fixture.root, "src", "unknown.tsx"));
    await new Promise((resolve) => {
      setTimeout(resolve, 250);
    });
    expect(dev.ws.send).not.toHaveBeenCalled();

    await rm(srcFile());
    dev.handlers["unlink"](srcFile());
    await vi.waitFor(() => expect(dev.ws.send).toHaveBeenCalledTimes(1));
  });

  it("cancels a pending re-index when the bundle closes", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    const dev = server();
    hooks.configureServer(dev);
    dev.handlers["add"](path.join(fixture.root, "src", "New.tsx"));
    hooks.closeBundle();
    await new Promise((resolve) => {
      setTimeout(resolve, 250);
    });
    expect(dev.ws.send).not.toHaveBeenCalled();
  });
});

describe("i18nWorks plugin dev server hot updates", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("ignores the plugin's own catalogue writes and unindexed files", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    const dev = server();
    hooks.configureServer(dev);
    await expect(hooks.handleHotUpdate({ file: fixture.localeFile("de") })).resolves.toStrictEqual([]);
    await expect(hooks.handleHotUpdate({ file: path.join(fixture.root, "src", "other.tsx") })).resolves.toBeUndefined();
    await new Promise((resolve) => {
      setTimeout(resolve, 250);
    });
    expect(dev.ws.send).not.toHaveBeenCalled();
  });

  it("re-syncs and pushes a hand-edited catalogue, so the edit is kept as the translation", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    const dev = server();
    hooks.configureServer(dev);
    const original = await readFile(fixture.localeFile("de"), "utf8");
    await writeFile(fixture.localeFile("de"), original.replace('"DE:Save"', '"Handmade"'));
    await expect(hooks.handleHotUpdate({ file: fixture.localeFile("de") })).resolves.toStrictEqual([]);
    await vi.waitFor(() => expect(dev.ws.send.mock.calls.length).toBeGreaterThan(0), { timeout: 2000 });
    const payload = dev.ws.send.mock.calls[0]?.[0] as { data: { catalogs: Record<string, Record<string, string>> } };
    expect(Object.values(payload.data.catalogs["de"])).toContain("Handmade");
  });

  it("logs an error instead of rejecting when a dev re-translation fails", async () => {
    await writeFile(srcFile(), SOURCE);
    const fake = fakeProvider();
    const translate = vi.fn<TranslationProvider["translate"]>((request) => fake.translate(request));
    const hooks = start({ locales: ["en", "de"], provider: { translate } }, "serve");
    await hooks.buildStart.call(context());
    const dev = server();
    hooks.configureServer(dev);
    await writeFile(srcFile(), SOURCE.replace("Save the file", "Broken"));
    translate.mockRejectedValue(new Error("offline"));
    await hooks.handleHotUpdate({ file: srcFile() });
    expect(fixture.logger.error).toHaveBeenCalledWith(expect.stringMatching(/re-translation failed: offline/u));
    expect(dev.ws.send).not.toHaveBeenCalled();
  });
});

describe("i18nWorks plugin dev server source re-translation", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("re-translates and pushes catalogues when an indexed source file is edited", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    const dev = server();
    hooks.configureServer(dev);
    await writeFile(srcFile(), SOURCE.replace("Save the file", "Save the note"));
    await hooks.handleHotUpdate({ file: srcFile() });
    const payloads = dev.ws.send.mock.calls.map((call) => call[0] as { data?: { catalogs?: Record<string, unknown> } });
    expect(payloads.some((p) => typeof p.data?.catalogs?.["de"] === "object")).toBeTruthy();
  });
});

describe("i18nWorks plugin dev server runtime module reloads", () => {
  const fixture = usePluginFixture();
  const { srcFile, start } = fixture;

  it("drops the cached runtime module and reloads when a module-scope message appears while serving", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ delivery: "runtime", locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    hooks.load(`\0${RUNTIME_MODULE}`);
    const dev = server();
    hooks.configureServer(dev);
    await writeFile(srcFile(), `${IMPORT}const title = t("Save");\nexport const App = () => title;\n`);
    await hooks.handleHotUpdate({ file: srcFile() });
    expect(dev.moduleGraph.invalidateModule).toHaveBeenCalledWith({ id: "runtime" });
    expect(dev.ws.send).toHaveBeenCalledWith({ type: "full-reload" });
  });

  it("reloads even when Vite has not cached the runtime module yet", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ delivery: "runtime", locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    hooks.load(`\0${RUNTIME_MODULE}`);
    const dev = server();
    dev.moduleGraph.getModuleById.mockReturnValue(undefined);
    hooks.configureServer(dev);
    await writeFile(srcFile(), `${IMPORT}const title = t("Save");\nexport const App = () => title;\n`);
    await hooks.handleHotUpdate({ file: srcFile() });
    expect(dev.moduleGraph.invalidateModule).not.toHaveBeenCalled();
    expect(dev.ws.send).toHaveBeenCalledWith({ type: "full-reload" });
  });

  it("does not reload when the module-scope messages are unchanged", async () => {
    await writeFile(srcFile(), SOURCE);
    const hooks = start({ delivery: "runtime", locales: ["en", "de"], provider: fakeProvider() }, "serve");
    await hooks.buildStart.call(context());
    hooks.load(`\0${RUNTIME_MODULE}`);
    const dev = server();
    hooks.configureServer(dev);
    await writeFile(srcFile(), SOURCE.replace("Save the file", "Save the note"));
    await hooks.handleHotUpdate({ file: srcFile() });
    expect(dev.moduleGraph.invalidateModule).not.toHaveBeenCalled();
    expect(dev.ws.send).not.toHaveBeenCalledWith({ type: "full-reload" });
  });
});
