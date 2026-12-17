import path from "node:path";

import { findAdapter } from "@i18n-works/compiler";
import type { SourceAdapter } from "@i18n-works/compiler";
import { pluginError } from "@i18n-works/core";

import { defaultImport, isModuleNotFound, resolveFromRoot } from "./module-resolve.js";

/** Metadata for a framework source adapter that is installed on demand rather than bundled by default. */
export interface OptionalAdapterSpec {
  readonly exportName: string;
  readonly extensions: readonly string[];
  readonly kind: string;
  readonly packageName: string;
}

/** Function that imports a resolved module specifier (file URL or package name). */
export type AdapterModuleImporter = (specifier: string) => Promise<Record<string, unknown>>;

/** Framework adapters loaded automatically when a project installs the matching adapter package. */
export const OPTIONAL_ADAPTERS: readonly OptionalAdapterSpec[] = [
  {
    exportName: "svelteAdapter",
    extensions: [".svelte"],
    kind: "Svelte",
    packageName: "@i18n-works/framework-svelte",
  },
  {
    exportName: "vueAdapter",
    extensions: [".vue"],
    kind: "Vue",
    packageName: "@i18n-works/framework-vue",
  },
  {
    exportName: "astroAdapter",
    extensions: [".astro"],
    kind: "Astro",
    packageName: "@i18n-works/framework-astro",
  },
];

/** Finds the optional adapter specification matching `filename`'s extension, if any. */
export function findOptionalAdapterSpec(filename: string): OptionalAdapterSpec | undefined {
  const extension = path.extname(filename);
  return OPTIONAL_ADAPTERS.find((spec) => spec.extensions.includes(extension));
}

/**
 * Loads an optional framework adapter package from `root`, falling back to standard package resolution. Throws a clear
 * install hint when the package is not installed.
 */
export async function loadOptionalAdapter(
  spec: OptionalAdapterSpec,
  root: string,
  importModule: AdapterModuleImporter = defaultImport,
  resolvePackage: (packageName: string, root: string) => string | undefined = resolveFromRoot,
): Promise<SourceAdapter> {
  const resolved = resolvePackage(spec.packageName, root);
  let loaded: Record<string, unknown>;
  try {
    loaded = await importModule(resolved ?? spec.packageName);
  } catch (error) {
    if (isModuleNotFound(error)) {
      throw pluginError(
        `${spec.kind} files need the "${spec.packageName}" package. Install it with your package manager.`,
      );
    }
    throw error;
  }
  const adapter = loaded[spec.exportName] as SourceAdapter | undefined;
  if (adapter === undefined) {
    throw pluginError(`package "${spec.packageName}" does not export "${spec.exportName}".`);
  }
  return adapter;
}

async function loadOrEvict(
  spec: OptionalAdapterSpec,
  root: string,
  cache: Map<string, Promise<SourceAdapter>>,
  importModule?: AdapterModuleImporter,
  resolvePackage?: (packageName: string, root: string) => string | undefined,
): Promise<SourceAdapter> {
  try {
    return await loadOptionalAdapter(spec, root, importModule, resolvePackage);
  } catch (error) {
    cache.delete(spec.packageName);
    throw error;
  }
}

/**
 * Returns the adapters to use for `filename`. Explicit adapters always take precedence. Plain JS/TS files return the
 * explicit list directly; `.svelte`, `.vue` and `.astro` files load their optional adapter package once and cache it.
 */
export async function resolveAdaptersForFile(
  filename: string,
  root: string,
  adapters: readonly SourceAdapter[],
  cache: Map<string, Promise<SourceAdapter>>,
  importModule?: AdapterModuleImporter,
  resolvePackage?: (packageName: string, root: string) => string | undefined,
): Promise<readonly SourceAdapter[]> {
  if (findAdapter(adapters, filename) !== undefined) return adapters;
  const spec = findOptionalAdapterSpec(filename);
  if (spec === undefined) return adapters;
  let pending = cache.get(spec.packageName);
  if (pending === undefined) {
    pending = loadOrEvict(spec, root, cache, importModule, resolvePackage);
    cache.set(spec.packageName, pending);
  }
  return [...adapters, await pending];
}
