import { importBundledModule, loadOptionsFile } from "@i18n-works/unplugin";
import type { OptionsLoader } from "@i18n-works/unplugin";
import { build } from "esbuild";

/**
 * Bundles the config file with esbuild, then imports the bundle. Packages stay external, so the config keeps its own
 * dependencies.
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
  return importBundledModule(file, output.text);
}

/** Loads `i18n-works.config.js` for esbuild, the same file a Vite project uses. */
export const loadEsbuildConfig: OptionsLoader = (root) => loadOptionsFile(root, (file) => bundleAndImport(file, root));
