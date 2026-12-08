import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { TranslationProvider, TranslationRequest } from "@i18n-works/core";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";
import type { Plugin } from "vite";

import { SOURCE } from "./index.helpers.js";

// Stands in for i18n-works.config.js. Validation runs in the config hook, so `configure` runs that hook.
const i18nWorks = (options: unknown): Plugin => createI18nWorksUnplugin(() => options).vite();

// Shape of the generated locale file under .i18n-works/locales.
type LocaleFile = { messages: Record<string, string>; sources: Record<string, string> };

function fakeProvider(): TranslationProvider & { calls: TranslationRequest[][] } {
  const calls: TranslationRequest[][] = [];
  return {
    calls,
    translate({ messages }): Promise<Record<string, string>> {
      calls.push(messages);
      return Promise.resolve(Object.fromEntries(messages.map((m) => [m.id, `DE:${m.source}`])));
    },
  };
}

let root: string;

async function readLocale(file: string): Promise<LocaleFile> {
  return JSON.parse(await readFile(path.join(root, file), "utf8")) as LocaleFile;
}

async function runBuild(plugin: ReturnType<typeof i18nWorks>): Promise<void> {
  const hooks = plugin as unknown as {
    buildStart: (this: unknown) => Promise<void>;
    config: (c: { root: string }, env: { command: string; mode: string }) => void;
    configResolved: (c: { build: { sourcemap: boolean }; root: string }) => void;
  };
  hooks.config({ root }, { command: "build", mode: "test" });
  hooks.configResolved({ build: { sourcemap: false }, root });
  await hooks.buildStart.call({
    addWatchFile: vi.fn<(file: string) => void>(),
    error(message: string) {
      throw new Error(message);
    },
    info: vi.fn<(message: string) => void>(),
    warn: vi.fn<(message: string) => void>(),
  });
}

// Gives each test in the enclosing describe a fresh project directory, removed afterwards.
function useTempRoot(): void {
  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-"));
    await mkdir(path.join(root, "src"), { recursive: true });
  });

  afterEach(async () => {
    await rm(root, { force: true, recursive: true });
  });
}

describe("i18nWorks build hook", () => {
  useTempRoot();

  it("translates new messages and re-requests those whose source text changed", async () => {
    await writeFile(path.join(root, "src/App.tsx"), SOURCE);
    const provider = fakeProvider();
    const plugin = i18nWorks({ locales: ["en", "de"], provider });

    await runBuild(plugin);
    expect(provider.calls.flat().map((m) => m.source)).toStrictEqual(["Save the file", "Save"]);
    const catalog = (await readLocale(".i18n-works/locales/de.json")).messages;
    expect(Object.values(catalog)).toStrictEqual(["DE:Save the file", "DE:Save"]);

    // Second build with unchanged sources must not call the provider again.
    await runBuild(i18nWorks({ locales: ["en", "de"], provider }));
    expect(provider.calls).toHaveLength(1);

    // Same ID with a source text that no longer matches the recorded source must be re-translated.
    const localePath = path.join(root, ".i18n-works/locales/de.json");
    const localeFile = await readLocale(".i18n-works/locales/de.json");
    const staleId = provider.calls[0][0].id;
    localeFile.sources[staleId] = "Previously translated text";
    await writeFile(localePath, JSON.stringify(localeFile));
    await runBuild(i18nWorks({ locales: ["en", "de"], provider }));
    expect(provider.calls).toHaveLength(2);
    expect(provider.calls[1].map((m) => m.id)).toStrictEqual([staleId]);
  });

  it("re-translates a message whose text changed in the source", async () => {
    await writeFile(path.join(root, "src/App.tsx"), SOURCE);
    const provider = fakeProvider();
    await runBuild(i18nWorks({ locales: ["en", "de"], provider }));

    await writeFile(path.join(root, "src/App.tsx"), SOURCE.replace("Save the file", "Save the document"));
    await runBuild(i18nWorks({ locales: ["en", "de"], provider }));
    expect(provider.calls).toHaveLength(2);
    expect(provider.calls[1].map((m) => m.source)).toStrictEqual(["Save the document"]);
  });

  it("fails when translations are missing and no provider is configured", async () => {
    await writeFile(path.join(root, "src/App.tsx"), SOURCE);
    const plugin = i18nWorks({ failOnMissingProvider: true, locales: ["en", "de"] });
    await expect(runBuild(plugin)).rejects.toThrow(/no provider is configured/u);
  });
});

describe("i18nWorks hot updates", () => {
  useTempRoot();

  it("re-indexes only the changed file on a hot update and skips the provider when nothing changed", async () => {
    await writeFile(path.join(root, "src/App.tsx"), SOURCE);
    await writeFile(
      path.join(root, "src/Other.tsx"),
      `import { t } from "virtual:i18n-works";\nexport function Other() { return <p>{t("Cancel")}</p>; }\n`,
    );
    const provider = fakeProvider();
    const plugin = i18nWorks({ locales: ["en", "de"], provider });
    const errors: string[] = [];
    const logger = {
      error: (message: string): number => errors.push(message),
      info: vi.fn<(message: string) => void>(),
      warn: vi.fn<(message: string) => void>(),
    };
    const hooks = plugin as unknown as {
      buildStart: (this: unknown) => Promise<void>;
      config: (c: { root: string }, env: { command: string; mode: string }) => void;
      configResolved: (c: { build: { sourcemap: boolean }; logger: unknown; root: string }) => void;
      handleHotUpdate: (context: { file: string }) => Promise<unknown>;
    };
    hooks.config({ root }, { command: "build", mode: "test" });
    hooks.configResolved({ build: { sourcemap: false }, logger, root });
    await hooks.buildStart.call({
      addWatchFile: vi.fn<(file: string) => void>(),
      error(message: string) {
        throw new Error(message);
      },
      info: vi.fn<(message: string) => void>(),
      warn: vi.fn<(message: string) => void>(),
    });
    expect(provider.calls.flat()).toHaveLength(3);

    await writeFile(path.join(root, "src/App.tsx"), SOURCE.replace("Save the file", "Save the document"));
    await hooks.handleHotUpdate({ file: path.join(root, "src/App.tsx") });
    expect(errors).toStrictEqual([]);
    expect(provider.calls).toHaveLength(2);
    expect(provider.calls[1].map((m) => m.source)).toContain("Save the document");

    await hooks.handleHotUpdate({ file: path.join(root, "src/App.tsx") });
    expect(errors).toStrictEqual([]);
    expect(provider.calls).toHaveLength(2);
  });
});

describe("plugin hooks", () => {
  type Hooks = {
    config: (this: unknown, userConfig: { root: string }, env: { command: string; mode: string }) => void;
    configResolved: (config: { build: { sourcemap: boolean }; command: string; root: string }) => void;
    load: (this: unknown, id: string) => unknown;
    resolveId: (this: unknown, id: string) => unknown;
  };
  const noopProvider: TranslationProvider = { translate: () => Promise.resolve({}) };

  it("resolves and loads the runtime module, and leaves other ids alone", () => {
    const hooks = i18nWorks({ locales: ["en", "de"], provider: noopProvider }) as unknown as Hooks;
    hooks.config({ root: process.cwd() }, { command: "build", mode: "test" });
    hooks.configResolved({ build: { sourcemap: false }, command: "build", root: process.cwd() });
    expect(hooks.resolveId.call({}, "virtual:i18n-works")).toBe("\0virtual:i18n-works");
    expect(hooks.resolveId.call({}, "/app/src/App.tsx")).toBeUndefined();
    expect(hooks.load.call({}, "\0virtual:i18n-works")).toContain("export");
    expect(hooks.load.call({}, "/app/src/App.tsx")).toBeUndefined();
  });

  it("names the config file in the error when the options value is not an object", () => {
    const hooks = i18nWorks("nope") as unknown as { config: (c: { root: string }, env: unknown) => void };
    expect(() => hooks.config({ root: process.cwd() }, { command: "build", mode: "test" })).toThrow(
      /invalid options in i18n-works\.config\.js/u,
    );
  });
});
