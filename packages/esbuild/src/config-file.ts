import { randomUUID } from "node:crypto";
import { rm, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

import { loadOptionsFile } from "@i18n-works/unplugin";
import type { OptionsLoader } from "@i18n-works/unplugin";
import { build } from "esbuild";

/**
 * Bundles the config file with esbuild, then imports the bundle. Packages stay external, so the config keeps its own
 * dependencies. The bundle is written beside the config so relative paths in it resolve the same way.
 */
async function bundleAndImport(file: string, root: string): Promise<unknown> {
  const result = await build({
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
  const bundled = `${file}.${randomUUID()}.mjs`;
  await writeFile(bundled, output.text);
  try {
    const mod = (await import(pathToFileURL(bundled).href)) as { default?: unknown };
    return mod.default;
  } finally {
    await rm(bundled, { force: true });
  }
}

/** Loads `vite-i18n.config.js` for esbuild, the same file a Vite project uses. */
export const loadEsbuildConfig: OptionsLoader = (root) => loadOptionsFile(root, (file) => bundleAndImport(file, root));
