import path from "node:path";

import { importBundledModule, loadOptionsFile } from "@i18n-works/unplugin";
import type { OptionsLoader } from "@i18n-works/unplugin";
import { rollup } from "rollup";
import type { OutputChunk } from "rollup";

/**
 * Bundles the config file with Rollup, then imports the bundle. Relative and absolute imports are bundled, so the
 * config can import sibling modules. Bare package imports stay external, so the config keeps its own dependencies.
 */
async function bundleAndImport(file: string): Promise<unknown> {
  const bundle = await rollup({
    external: (id) => !id.startsWith(".") && !path.isAbsolute(id),
    input: file,
    logLevel: "silent",
  });
  try {
    const { output } = await bundle.generate({ format: "es" });
    // One entry module always produces one chunk, so the first output is the bundled config.
    const [entry] = output as [OutputChunk];
    return await importBundledModule(file, entry.code);
  } finally {
    await bundle.close();
  }
}

/** Loads `i18n-works.config.js` for Rollup, the same file a Vite project uses. */
export const loadRollupConfig: OptionsLoader = (root) => loadOptionsFile(root, bundleAndImport);
