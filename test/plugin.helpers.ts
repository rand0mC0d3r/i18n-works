import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { TranslationProvider, TranslationRequest } from "@i18n-works/core";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";
import type { Plugin } from "vite";

import type { I18nWorksOptions } from "../src/index.js";

export const IMPORT = `import { t } from "virtual:i18n-works";\n`;
export const SOURCE = `${IMPORT}export function App() { return <button title={t("Save the file")}>{t("Save")}</button>; }\n`;
export const TWO_SAVES = `${IMPORT}export function App() { return <div><button>{t("Save")}</button><button>{t("Save")}</button></div>; }\n`;
export const ONE_SAVE = `${IMPORT}export function App() { return <div><button>{t("Save")}</button></div>; }\n`;

// Stands in for i18n-works.config.js: the options are handed straight to the plugin's config hook.
export const i18nWorks = (options: unknown): Plugin => createI18nWorksUnplugin(() => options).vite();

export interface Ctx {
  addWatchFile: ReturnType<typeof vi.fn>;
  error: ReturnType<typeof vi.fn>;
  info: ReturnType<typeof vi.fn>;
  warn: ReturnType<typeof vi.fn>;
}

export interface FakeServer {
  handlers: Record<string, (file: string) => void>;
  moduleGraph: { getModuleById: ReturnType<typeof vi.fn>; invalidateModule: ReturnType<typeof vi.fn> };
  watcher: { on: (event: string, handler: (file: string) => void) => void };
  ws: { send: ReturnType<typeof vi.fn> };
}

export interface Hooks {
  buildStart(this: Ctx): Promise<void>;
  closeBundle(): void;
  config(userConfig: { root: string }, env: { command: string; mode: string }): void;
  configResolved(config: Record<string, unknown>): void;
  configureServer(server: FakeServer): void;
  handleHotUpdate(ctx: { file: string }): Promise<unknown>;
  load(id: string): string | undefined;
  resolveId(id: string): string | undefined;
  transform(this: Ctx, code: string, id: string): Promise<null | { code: string; map: unknown }>;
}

interface Logger {
  error: ReturnType<typeof vi.fn<(message: string) => void>>;
  info: ReturnType<typeof vi.fn<(message: string) => void>>;
  warn: ReturnType<typeof vi.fn<(message: string) => void>>;
}

export interface PluginFixture {
  localeFile: (locale: string) => string;
  logger: Logger;
  root: string;
  srcFile: (name?: string) => string;
  start: (options: I18nWorksOptions, command?: "build" | "serve", sourcemap?: boolean) => Hooks;
}

export const context = (): Ctx => ({
  addWatchFile: vi.fn<(file: string) => void>(),
  error: vi.fn<(message: string) => never>((message) => {
    throw new Error(message);
  }),
  info: vi.fn<(message: string) => void>(),
  warn: vi.fn<(message: string) => void>(),
});

export const fakeProvider = (): TranslationProvider & { calls: TranslationRequest[][] } => {
  const calls: TranslationRequest[][] = [];
  return {
    calls,
    translate({ messages }): Promise<Record<string, string>> {
      calls.push(messages);
      return Promise.resolve(Object.fromEntries(messages.map((m) => [m.id, `DE:${m.source}`])));
    },
  };
};

// Shape of the generated locale file under .i18n-works/locales.
export type LocaleFile = { messages: Record<string, string>; sources: Record<string, string> };

export async function readJson<T>(file: string): Promise<T> {
  return JSON.parse(await readFile(file, "utf8")) as T;
}

const newLogger = (): Logger => ({
  error: vi.fn<(message: string) => void>(),
  info: vi.fn<(message: string) => void>(),
  warn: vi.fn<(message: string) => void>(),
});

// Registers the temp-project setup and teardown hooks. Call it inside a describe block.
export function usePluginFixture(): PluginFixture {
  const savedLocaleEnv = process.env["I18N_WORKS_LOCALE"];
  const fixture: PluginFixture = {
    localeFile: (locale) => path.join(fixture.root, ".i18n-works/locales", `${locale}.json`),
    logger: newLogger(),
    root: "",
    srcFile: (name = "App.tsx") => path.join(fixture.root, "src", name),
    start(options, command = "build", sourcemap = false) {
      // The transform hook is an object with an order and a handler; the tests call the handler directly.
      const plugin = i18nWorks(options) as unknown as Omit<Hooks, "transform"> & {
        transform: { handler: Hooks["transform"] };
      };
      plugin.config({ root: fixture.root }, { command, mode: "test" });
      plugin.configResolved({ build: { sourcemap }, command, logger: fixture.logger, root: fixture.root });
      return { ...plugin, transform: plugin.transform.handler };
    },
  };

  beforeEach(async () => {
    fixture.root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-plugin-"));
    await mkdir(path.join(fixture.root, "src"), { recursive: true });
    fixture.logger = newLogger();
    delete process.env["I18N_WORKS_LOCALE"];
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    if (savedLocaleEnv === undefined) delete process.env["I18N_WORKS_LOCALE"];
    else process.env["I18N_WORKS_LOCALE"] = savedLocaleEnv;
    await rm(fixture.root, { force: true, recursive: true });
  });

  return fixture;
}
