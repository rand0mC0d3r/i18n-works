import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { I18nWorksOptions } from "@i18n-works/core";
import type { Plugin } from "vite";

import { createAnalogPlugin } from "../src/index.js";

type BuildStartHook = (this: BuildContext) => Promise<void>;
type ConfigHook = (
  config: { root?: string },
  env: { command: "build" | "serve"; mode: string },
) => Promise<void> | void;
type ConfigResolvedHook = (config: {
  build: { sourcemap: boolean };
  command: "build" | "serve";
  logger: { error: (m: string) => void; info: (m: string) => void; warn: (m: string) => void };
  root: string;
}) => void;
export type HandleHotUpdateHook = (ctx: { file: string }) => Promise<[] | undefined>;
export type LoadHook = (id: string) => string | undefined;
export type ResolveIdHook = (id: string) => string | undefined;
type TransformContext = { addWatchFile: (f: string) => void; warn: (m: string) => void };
export type TransformObject = {
  handler: (this: TransformContext, code: string, id: string) => Promise<null | { code: string; map: unknown }>;
  order: string;
};

export interface BuildContext {
  addWatchFile: ReturnType<typeof vi.fn<(file: string) => void>>;
  error: ReturnType<typeof vi.fn<(message: string) => never>>;
  info: ReturnType<typeof vi.fn<(message: string) => void>>;
  warn: ReturnType<typeof vi.fn<(message: string) => void>>;
}

export const GERMAN_PROVIDER = {
  translate: ({ messages }: { messages: { id: string; source: string }[] }): Promise<Record<string, string>> =>
    Promise.resolve(Object.fromEntries(messages.map((message) => [message.id, `[de] ${message.source}`]))),
};

function createBuildContext(): BuildContext {
  return {
    addWatchFile: vi.fn<(file: string) => void>(),
    error: vi.fn<(message: string) => never>((message) => {
      throw new Error(message);
    }),
    info: vi.fn<(message: string) => void>(),
    warn: vi.fn<(message: string) => void>(),
  };
}

export function createTransformContext(): {
  addWatchFile: ReturnType<typeof vi.fn<(file: string) => void>>;
  warn: ReturnType<typeof vi.fn<(message: string) => void>>;
} {
  return {
    addWatchFile: vi.fn<(file: string) => void>(),
    warn: vi.fn<(message: string) => void>(),
  };
}

export async function initPlugin(
  root: string,
  options: I18nWorksOptions,
  command: "build" | "serve" = "build",
): Promise<{ ctx: BuildContext; plugin: Plugin }> {
  const plugin = createAnalogPlugin(() => options);
  const configHook = plugin.config as unknown as ConfigHook;
  const resolvedHook = plugin.configResolved as unknown as ConfigResolvedHook;
  const buildStartHook = plugin.buildStart as unknown as BuildStartHook;

  await configHook({ root }, { command, mode: command === "build" ? "production" : "development" });
  resolvedHook({
    build: { sourcemap: true },
    command,
    logger: {
      error: vi.fn<(message: string) => void>(),
      info: vi.fn<(message: string) => void>(),
      warn: vi.fn<(message: string) => void>(),
    },
    root,
  });
  const ctx = createBuildContext();
  await buildStartHook.call(ctx);
  return { ctx, plugin };
}

export async function setupProject(): Promise<{ appFile: string; dir: string }> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-analog-plugin-"));
  const srcDir = path.join(dir, "src");
  await mkdir(srcDir, { recursive: true });
  const appFile = path.join(srcDir, "app.component.ts");
  await writeFile(
    appFile,
    `
    import { t, tt, tauto } from "virtual:i18n-works";
    export class AppComponent {
      protected readonly t = t;
      protected readonly tt = tt;
      readonly title = t("Welcome to Analog");
      readonly hint = tauto("Dashboard", "Nav heading");
      summary(count: number): string {
        return tt("{count} items", { count });
      }
    }
    `,
    "utf8",
  );
  return { appFile, dir };
}

export async function setupExternalTemplateProject(): Promise<{ dir: string; htmlFile: string; tsFile: string }> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-analog-ext-"));
  const compilerDir = path.join(dir, "node_modules", "@angular", "compiler");
  await mkdir(compilerDir, { recursive: true });
  await mkdir(path.join(dir, "src"), { recursive: true });
  await writeFile(
    path.join(compilerDir, "package.json"),
    JSON.stringify({ main: "index.cjs", name: "@angular/compiler", version: "22.0.0" }),
    "utf8",
  );
  await writeFile(
    path.join(compilerDir, "index.cjs"),
    `exports.parseTemplate = (tpl) => {
      const m = /t\\("([^"]+)"\\)/.exec(tpl);
      if (!m) return { errors: null, nodes: [] };
      const raw = m[0];
      return {
        errors: null,
        nodes: [{ value: { source: raw, ast: { args: [{}], span: { start: 0, end: raw.length }, sourceSpan: { start: m.index, end: m.index + raw.length }, receiver: { name: "t", span: { start: 0, end: 1 }, receiver: { span: { start: 0, end: 0 } } } } } }]
      };
    };`,
    "utf8",
  );
  const htmlFile = path.join(dir, "src", "hero.html");
  const tsFile = path.join(dir, "src", "hero.ts");
  await writeFile(htmlFile, `<h1>{{ t("Hero title") }}</h1>`, "utf8");
  await writeFile(
    tsFile,
    `import { Component } from "@angular/core";\nimport { t } from "virtual:i18n-works";\n@Component({ templateUrl: "./hero.html" })\nexport class Hero { protected readonly t = t; }\n`,
    "utf8",
  );
  return { dir, htmlFile, tsFile };
}

export function attachMockServer(plugin: Plugin): void {
  const configureServer = plugin.configureServer as (server: unknown) => void;
  configureServer({
    moduleGraph: {
      getModuleById: vi.fn<(id: string) => unknown>(),
      invalidateModule: vi.fn<(mod: unknown) => void>(),
    },
    restart: vi.fn<() => Promise<void>>(() => Promise.resolve()),
    watcher: { on: vi.fn<(event: string, handler: (file: string) => void) => void>() },
    ws: { send: vi.fn<(payload: unknown) => void>() },
  });
}
