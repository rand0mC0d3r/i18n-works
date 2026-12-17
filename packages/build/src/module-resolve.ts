import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { FORMAT_MODULE } from "@i18n-works/compiler";

const MODULE_NOT_FOUND_CODES = new Set(["ERR_MODULE_NOT_FOUND", "MODULE_NOT_FOUND"]);
const resolvedPackages = new Map<string, null | string>();
const resolvedEntries = new Map<string, string>();

/**
 * Resolves a package relative to `@i18n-works/build` when its built entry exists on disk, caching the result. Returns
 * `undefined` when the entry has not been built yet (for example in an unbuilt monorepo checkout).
 */
export function resolveInstalledPackage(specifier: string = FORMAT_MODULE): string | undefined {
  const cached = resolvedPackages.get(specifier);
  if (cached !== undefined) return cached ?? undefined;
  let resolved: null | string = null;
  try {
    const candidate = fileURLToPath(import.meta.resolve(specifier));
    if (existsSync(candidate)) resolved = candidate;
  } catch {
    resolved = null;
  }
  resolvedPackages.set(specifier, resolved);
  return resolved ?? undefined;
}

/**
 * Resolves a package entry path relative to `@i18n-works/build` without checking disk existence, caching the result.
 * Useful when a bundler alias requires a target path even in an unbuilt workspace checkout.
 */
export function resolvePackageEntry(specifier: string = FORMAT_MODULE): string {
  const cached = resolvedEntries.get(specifier);
  if (cached !== undefined) return cached;
  const resolved = fileURLToPath(import.meta.resolve(specifier));
  resolvedEntries.set(specifier, resolved);
  return resolved;
}

/**
 * Resolves `@i18n-works/runtime` via `createRequire` from `packageAnchor` (or `@i18n-works/build`) first, falling back
 * to `projectRoot`, or `undefined` if not installed.
 */
export function resolveRuntimePackage(projectRoot: string, packageAnchor?: string): string | undefined {
  const anchors = [packageAnchor ?? import.meta.url, path.join(projectRoot, "package.json")];
  for (const anchor of anchors) {
    if (!anchor) continue;
    try {
      return createRequire(anchor).resolve(FORMAT_MODULE);
    } catch {
      // Try the next resolution anchor.
    }
  }
  return undefined;
}

/** True when a dynamic import or `createRequire.resolve` error indicates a missing module. */
export function isModuleNotFound(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const { code, name } = error as { code?: unknown; name?: unknown };
  if (typeof code === "string" && MODULE_NOT_FOUND_CODES.has(code)) return true;
  // Bun throws a ResolveMessage when a dynamic import cannot locate a package.
  return name === "ResolveMessage";
}

/** Dynamically imports a resolved module specifier (file URL or package name). */
export function defaultImport(specifier: string): Promise<Record<string, unknown>> {
  return import(specifier) as Promise<Record<string, unknown>>;
}

function isRequireExportMismatch(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === "ERR_PACKAGE_PATH_NOT_EXPORTED"
  );
}

/** Resolves `packageName` relative to `root`, returning its `file:` URL or `undefined` when not installed there. */
export function resolveFromRoot(packageName: string, root: string): string | undefined {
  try {
    const requireFromRoot = createRequire(path.join(root, "package.json"));
    return pathToFileURL(requireFromRoot.resolve(packageName)).href;
  } catch (error) {
    if (isModuleNotFound(error) || isRequireExportMismatch(error)) return undefined;
    throw error;
  }
}
