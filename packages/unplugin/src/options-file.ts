import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

import { CONFIG_FILE_NAME, configFilePath, pluginError } from "@i18n-works/core";

/** The command and mode that the options file is loaded for. Vite passes the same shape to its config hook. */
export interface LoadEnv {
  command: "build" | "serve";
  mode: string;
}

/** Returns the raw plugin options for a project root, or a promise of them. Validation happens in the plugin. */
export type OptionsLoader = (root: string, env: LoadEnv) => unknown;

const EXAMPLE = `export default {
    locales: ["en", "de"],
    sourceLocale: "en",
  };`;

/**
 * Evaluates bundled ES module code and returns its default export. The code is written beside `file` so relative paths
 * in it resolve the same way, then removed once it has been imported.
 */
export async function importBundledModule(file: string, code: string): Promise<unknown> {
  const bundled = `${file}.${randomUUID()}.mjs`;
  await writeFile(bundled, code);
  try {
    const mod = (await import(pathToFileURL(bundled).href)) as { default?: unknown };
    return mod.default;
  } finally {
    await rm(bundled, { force: true });
  }
}

/**
 * Reads `i18n-works.config.js` from `root`, using `importFile` to evaluate it with the bundler's own loader. A missing
 * or unloadable file throws an error that says how to fix it.
 */
export async function loadOptionsFile(root: string, importFile: (file: string) => Promise<unknown>): Promise<unknown> {
  const file = configFilePath(root);
  if (!existsSync(file)) {
    throw pluginError(
      `${CONFIG_FILE_NAME} was not found in ${root}. Create it in the project root with the plugin options as the default export, for example:\n\n  ${EXAMPLE}\n\nThe README lists every option.`,
    );
  }
  try {
    return await importFile(file);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw pluginError(
      `could not load ${CONFIG_FILE_NAME}: ${reason}. Check the file for syntax errors and make sure it has a default export that is an object.`,
    );
  }
}

/**
 * Loads `i18n-works.config.js` with Node's own module loader, for bundlers that have no loader of their own, such as
 * webpack and rspack. Node runs the file as it is, so it must be plain ES module code: TypeScript and extensionless
 * sibling imports are not bundled. The URL carries a unique query so that a reload reads the file again, since Node
 * caches modules by URL.
 */
export const loadNativeConfig: OptionsLoader = (root) =>
  loadOptionsFile(root, async (file) => {
    const url = `${pathToFileURL(file).href}?reload=${randomUUID()}`;
    const mod = (await import(url)) as { default?: unknown };
    return mod.default;
  });
