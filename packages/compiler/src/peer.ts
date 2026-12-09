import type { createRequire } from "node:module";

import { pluginError } from "@i18n-works/core";

type RequireFn = ReturnType<typeof createRequire>;

/**
 * Loads a framework compiler from the project, so the plugin parses with the same version the framework builds with.
 * The compilers are optional peers, needed only for files of that kind that import `t()`.
 *
 * @param specifier Module to load, such as `svelte/compiler`.
 * @param packageName Package to install, named in the error when the module is missing.
 * @param kind Human-readable file kind, such as `Svelte`.
 * @param requireFrom Require function of the adapter package, so the peer resolves from the project it runs in.
 */
export function loadPeer(specifier: string, packageName: string, kind: string, requireFrom: RequireFn): unknown {
  try {
    return requireFrom(specifier);
  } catch {
    throw pluginError(`${kind} files need the "${packageName}" package. Install it with your package manager.`);
  }
}
