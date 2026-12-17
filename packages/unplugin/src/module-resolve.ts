import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MODULE_NOT_FOUND_CODES = new Set(["ERR_MODULE_NOT_FOUND", "MODULE_NOT_FOUND"]);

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
