import { createRequire } from "node:module";

import { pluginError } from "../messages.js";

const requireFrom = createRequire(import.meta.url);

/**
 * Loads a framework compiler from the project, so the plugin parses with the same version the framework builds with.
 * The compilers are optional peers, needed only for files of that kind that import `t()`.
 *
 * @param specifier Module to load, such as `svelte/compiler`.
 * @param packageName Package to install, named in the error when the module is missing.
 * @param kind Human-readable file kind, such as `Svelte`.
 */
export function loadPeer<T>(specifier: string, packageName: string, kind: string): T {
  try {
    return requireFrom(specifier) as T;
  } catch {
    throw pluginError(`${kind} files need the "${packageName}" package. Install it with your package manager.`);
  }
}
