import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Parcel } from "@parcel/core";
import type SourceMap from "@parcel/source-map";
import * as esbuild from "esbuild";

const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));
const CONFIG_SYMBOL = Symbol.for("parcel-plugin-config");
export const ENTRY = `import { t } from "virtual:i18n-works";\nconsole.log(t("Save"));\n`;
export const RUNTIME_ENTRY = `import { setLocale, t } from "virtual:i18n-works";\nexport function render() { return t("Save"); }\nexport { setLocale };\n`;
export const CONFIG = `export default { locales: ["en", "de"], sourceLocale: "en", failOnMissingProvider: false };\n`;
export const RUNTIME_CONFIG = `export default { delivery: "runtime", locales: ["en", "de"], sourceLocale: "en", failOnMissingProvider: false };\n`;
export const OPTIONS = { failOnMissingProvider: false, locales: ["en", "de"], sourceLocale: "en" };
export const RUNTIME_STUB = `export function formatMessage(message) { return message; }\nexport function formatAutoPluralMessage(message) { return message; }\n`;

export interface MockLogger {
  info(d: { message: string }): void;
  warn(d: { message: string }): void;
}

export interface ResolverConfigShape {
  resolve(args: { logger: MockLogger; options: { projectRoot: string }; specifier: string }): Promise<null | {
    code?: string;
    filePath?: string;
    invalidateOnEnvChange?: string[];
    invalidateOnFileChange?: string[];
  }>;
}

export interface TransformerConfigShape {
  transform(args: {
    asset: {
      env: { sourceMap?: unknown };
      filePath: string;
      getCode(): Promise<string>;
      getMap(): Promise<null | SourceMap>;
      invalidateOnEnvChange(key: string): void;
      invalidateOnFileChange(file: string): void;
      setCode(code: string): void;
      setMap(map: SourceMap): void;
    };
    logger: MockLogger;
    options: { projectRoot: string };
  }): Promise<unknown[]>;
}

export function readPluginConfig(plugin: object): unknown {
  return Reflect.get(plugin, CONFIG_SYMBOL);
}

export async function createParcelProject(entry = ENTRY, config = CONFIG): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-parcel-"));
  await mkdir(path.join(root, "src"));
  await writeFile(path.join(root, "src", "app.js"), entry);
  await writeFile(path.join(root, "i18n-works.config.js"), config);
  await writeFile(
    path.join(root, "package.json"),
    JSON.stringify({ name: "parcel-test", private: true, type: "module" }),
  );
  await writeFile(path.join(root, "package-lock.json"), "{}");
  return root;
}

export function createLogger(): MockLogger {
  return {
    info: vi.fn<(d: { message: string }) => void>(),
    warn: vi.fn<(d: { message: string }) => void>(),
  };
}

const WORKSPACE_PACKAGES = ["compiler", "core", "providers", "runtime", "unplugin"] as const;

/** Bundles the Parcel resolver and transformer directly from TypeScript sources so CI tests do not require `dist/`. */
export async function buildParcelPlugins(root: string): Promise<{ resolverPath: string; transformerPath: string }> {
  const outdir = path.join(root, ".parcel-plugins");
  const alias = Object.fromEntries(
    WORKSPACE_PACKAGES.map((pkg) => [`@i18n-works/${pkg}`, path.join(REPO_ROOT, "packages", pkg, "src", "index.ts")]),
  );
  const oxcParserEntry = createRequire(path.join(REPO_ROOT, "packages/compiler/package.json")).resolve("oxc-parser");
  await esbuild.build({
    alias,
    bundle: true,
    entryPoints: [
      path.join(REPO_ROOT, "packages/bundler-parcel/src/resolver.ts"),
      path.join(REPO_ROOT, "packages/bundler-parcel/src/transformer.ts"),
    ],
    external: ["@parcel/source-map"],
    format: "cjs",
    logOverride: { "empty-import-meta": "silent" },
    outdir,
    outExtension: { ".js": ".cjs" },
    platform: "node",
    plugins: [
      {
        name: "external-oxc-parser",
        setup(build): void {
          build.onResolve({ filter: /^oxc-parser$/ }, () => ({ external: true, path: oxcParserEntry }));
        },
      },
    ],
    supported: { "dynamic-import": true },
    target: "node22",
  });
  return {
    resolverPath: path.join(outdir, "resolver.cjs"),
    transformerPath: path.join(outdir, "transformer.cjs"),
  };
}

export async function runParcelBuild(
  root: string,
  distDir: string,
  cacheDir: string,
  sourceMaps: boolean,
): Promise<string> {
  const options: ConstructorParameters<typeof Parcel>[0] = {
    cacheDir,
    config: path.join(root, ".parcelrc"),
    defaultTargetOptions: { distDir, isLibrary: false, shouldOptimize: false, sourceMaps },
    entries: path.join(root, "src", "app.js"),
    mode: "production",
    shouldDisableCache: true,
  };
  const { NODE_V8_COVERAGE: _, ...cleanEnv } = process.env;
  execFileSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      `import { Parcel } from "@parcel/core"; await new Parcel(${JSON.stringify(options)}).run();`,
    ],
    { cwd: root, env: cleanEnv, stdio: "pipe" },
  );
  const names = await readdir(distDir);
  const contents = await Promise.all(
    names.filter((name) => name.endsWith(".js")).map((name) => readFile(path.join(distDir, name), "utf8")),
  );
  return contents.join("\n");
}

export async function runAssetTransform(
  transformer: TransformerConfigShape,
  root: string,
  sourceMap: boolean,
  existingMap: null | SourceMap = null,
): Promise<{ code: string; envInvalidations: string[]; fileInvalidations: string[]; map: null | SourceMap }> {
  const envInvalidations: string[] = [];
  const fileInvalidations: string[] = [];
  let writtenCode = "";
  let writtenMap: null | SourceMap = null;
  await transformer.transform({
    asset: {
      env: sourceMap ? { sourceMap: {} } : {},
      filePath: path.join(root, "src", "app.js"),
      getCode: () => Promise.resolve(ENTRY),
      getMap: () => Promise.resolve(existingMap),
      invalidateOnEnvChange: (key) => {
        envInvalidations.push(key);
      },
      invalidateOnFileChange: (file) => {
        fileInvalidations.push(file);
      },
      setCode: (code) => {
        writtenCode = code;
      },
      setMap: (map) => {
        writtenMap = map;
      },
    },
    logger: createLogger(),
    options: { projectRoot: root },
  });
  return { code: writtenCode, envInvalidations, fileInvalidations, map: writtenMap };
}

export async function seedGermanTranslation(root: string): Promise<void> {
  const registry = JSON.parse(await readFile(path.join(root, ".i18n-works", "registry.json"), "utf8")) as {
    entries: Record<string, { id: string; source: string }>;
  };
  const [entry] = Object.values(registry.entries);
  await writeFile(
    path.join(root, ".i18n-works", "locales", "de.json"),
    JSON.stringify({ messages: { [entry.id]: "Speichern" }, sources: { [entry.id]: entry.source } }),
  );
}
