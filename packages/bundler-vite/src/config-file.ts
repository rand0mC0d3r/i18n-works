import { loadOptionsFile } from "@i18n-works/unplugin";
import type { LoadEnv, OptionsLoader } from "@i18n-works/unplugin";
import { loadConfigFromFile } from "vite";

/**
 * Loads `i18n-works.config.js` from the Vite root with Vite's own config loader, so it can use `import`, `process.env`
 * and `import.meta.url` like a vite config. Missing or unloadable files throw an error that says how to fix them.
 */
export const loadViteConfig: OptionsLoader = (root, env: LoadEnv) =>
  loadOptionsFile(root, async (file) => (await loadConfigFromFile(env, file, root))?.config);
