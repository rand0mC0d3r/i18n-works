import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { CONFIG_FILE_NAME, pluginError } from "@i18n-works/core";

import { importBundledModule, loadNativeConfig, loadOptionsFile } from "./options-file.js";
import type { LoadEnv, OptionsLoader } from "./options-file.js";

/** Function that dynamically imports a resolved module specifier (file URL or package name). */
export type ConfigModuleImporter = (specifier: string) => Promise<Record<string, unknown>>;

/** Function that resolves a package name relative to a project root, or returns undefined if not found. */
export type ConfigPackageResolver = (packageName: string, root: string) => string | undefined;

interface ViteConfigModule {
  loadConfigFromFile(
    configEnv: LoadEnv,
    configFile?: string,
    configRoot?: string,
    logLevel?: "error" | "info" | "silent" | "warn",
  ): Promise<null | { config?: unknown }>;
}

interface EsbuildConfigModule {
  build(options: Record<string, unknown>): Promise<{ outputFiles: { text: string }[] }>;
}

interface RollupConfigModule {
  rollup(options: Record<string, unknown>): Promise<{
    close(): Promise<void>;
    generate(outputOptions: Record<string, unknown>): Promise<{ output: { code: string }[] }>;
  }>;
}

const MODULE_NOT_FOUND_CODES = new Set(["ERR_MODULE_NOT_FOUND", "MODULE_NOT_FOUND"]);

function isModuleNotFound(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { code, name } = error as { code?: unknown; name?: unknown };
  if (typeof code === "string" && MODULE_NOT_FOUND_CODES.has(code)) return true;
  // Bun throws a ResolveMessage when a dynamic import cannot locate a package.
  return name === "ResolveMessage";
}

function defaultImport(specifier: string): Promise<Record<string, unknown>> {
  return import(specifier) as Promise<Record<string, unknown>>;
}

function resolveFromRoot(packageName: string, root: string): string | undefined {
  try {
    const requireFromRoot = createRequire(path.join(root, "package.json"));
    return pathToFileURL(requireFromRoot.resolve(packageName)).href;
  } catch (error) {
    if (isModuleNotFound(error)) return undefined;
    throw error;
  }
}

async function importOptionalBundler(
  packageName: string,
  root: string,
  importModule: ConfigModuleImporter,
  resolvePackage: ConfigPackageResolver,
): Promise<Record<string, unknown> | undefined> {
  const resolved = resolvePackage(packageName, root);
  try {
    return await importModule(resolved ?? packageName);
  } catch (error) {
    if (isModuleNotFound(error)) return undefined;
    throw error;
  }
}

async function importRequiredBundler(
  packageName: string,
  kind: string,
  root: string,
  importModule: ConfigModuleImporter,
  resolvePackage: ConfigPackageResolver,
): Promise<Record<string, unknown>> {
  const loaded = await importOptionalBundler(packageName, root, importModule, resolvePackage);
  if (loaded === undefined) {
    throw pluginError(
      `Loading ${CONFIG_FILE_NAME} with ${kind} requires "${packageName}". Install it with your package manager.`,
    );
  }
  return loaded;
}

/** Creates an {@link OptionsLoader} that lazily imports Vite and uses `loadConfigFromFile` with `"silent"` logging. */
export function createViteConfigLoader(
  importModule: ConfigModuleImporter = defaultImport,
  resolvePackage: ConfigPackageResolver = resolveFromRoot,
): OptionsLoader {
  return async (root: string, env: LoadEnv): Promise<unknown> => {
    const vite = (await importRequiredBundler(
      "vite",
      "Vite",
      root,
      importModule,
      resolvePackage,
    )) as unknown as ViteConfigModule;
    return loadOptionsFile(root, async (file) => (await vite.loadConfigFromFile(env, file, root, "silent"))?.config);
  };
}

/** Creates an {@link OptionsLoader} that lazily imports esbuild and bundles `i18n-works.config.js` before importing. */
export function createEsbuildConfigLoader(
  importModule: ConfigModuleImporter = defaultImport,
  resolvePackage: ConfigPackageResolver = resolveFromRoot,
): OptionsLoader {
  return async (root: string): Promise<unknown> => {
    const esbuild = (await importRequiredBundler(
      "esbuild",
      "esbuild",
      root,
      importModule,
      resolvePackage,
    )) as unknown as EsbuildConfigModule;
    return loadOptionsFile(root, async (file) => {
      const result = await esbuild.build({
        absWorkingDir: root,
        bundle: true,
        entryPoints: [file],
        format: "esm",
        logLevel: "silent",
        packages: "external",
        platform: "node",
        write: false,
      });
      const [output] = result.outputFiles;
      return importBundledModule(file, output.text);
    });
  };
}

/** Creates an {@link OptionsLoader} that lazily imports Rollup and bundles `i18n-works.config.js` before importing. */
export function createRollupConfigLoader(
  importModule: ConfigModuleImporter = defaultImport,
  resolvePackage: ConfigPackageResolver = resolveFromRoot,
): OptionsLoader {
  return async (root: string): Promise<unknown> => {
    const rollupModule = (await importRequiredBundler(
      "rollup",
      "Rollup",
      root,
      importModule,
      resolvePackage,
    )) as unknown as RollupConfigModule;
    return loadOptionsFile(root, async (file) => {
      const bundle = await rollupModule.rollup({
        external: (id: string) => !id.startsWith(".") && !path.isAbsolute(id),
        input: file,
        logLevel: "silent",
      });
      try {
        const { output } = await bundle.generate({ format: "es" });
        const [entry] = output;
        return await importBundledModule(file, entry.code);
      } finally {
        await bundle.close();
      }
    });
  };
}

/**
 * Creates a bundler-agnostic {@link OptionsLoader} for CLI tools: uses Vite's config loader when Vite is installed in
 * the project, and falls back to Node's native module loader when Vite is absent.
 */
export function createProjectConfigLoader(
  importModule: ConfigModuleImporter = defaultImport,
  resolvePackage: ConfigPackageResolver = resolveFromRoot,
): OptionsLoader {
  return async (root: string, env: LoadEnv): Promise<unknown> => {
    const vite = (await importOptionalBundler("vite", root, importModule, resolvePackage)) as
      undefined | ViteConfigModule;
    if (vite !== undefined) {
      return loadOptionsFile(root, async (file) => (await vite.loadConfigFromFile(env, file, root, "silent"))?.config);
    }
    return loadNativeConfig(root, env);
  };
}

/** Loads `i18n-works.config.js` using Vite's config loader (lazily imported). */
export const loadViteConfig: OptionsLoader = createViteConfigLoader();

/** Loads `i18n-works.config.js` using esbuild (lazily imported). */
export const loadEsbuildConfig: OptionsLoader = createEsbuildConfigLoader();

/** Loads `i18n-works.config.js` using Rollup (lazily imported). */
export const loadRollupConfig: OptionsLoader = createRollupConfigLoader();

/** Loads `i18n-works.config.js` with Vite when available, otherwise with Node's native module loader. */
export const loadProjectConfig: OptionsLoader = createProjectConfigLoader();
