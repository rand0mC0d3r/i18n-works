import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import path from "node:path";

import { loadI18nConfig } from "../config-file.js";
import { DEFAULT_ORPHAN_RETENTION_MINUTES, pruneOrphans } from "../identity/registry.js";
import { loadRegistry, pruneLocaleFile, readLocaleFile, saveRegistry, writeLocaleFile } from "../io/store.js";
import type { LocaleFile } from "../io/store.js";
import { validateOptions } from "../options.js";
import type { Registry, RegistryEntry } from "../types.js";
import { consoleWarning, listLocaleFiles, resolveCatalogLocation } from "./common.js";
import type { CatalogOptions } from "./common.js";

export interface PruneOptions extends CatalogOptions {
  /** Orphans last seen longer ago than this many minutes are removed. Defaults to 30 days. */
  retentionMinutes?: number;
}

/**
 * What {@link prune} would do, computed without writing anything. `registry` is the loaded registry with the orphans
 * removed, and is `undefined` when no registry exists yet.
 */
export interface PrunePlan {
  /** Configured locale files with stale keys, already rewritten without them. */
  catalogs: { file: string; pruned: LocaleFile; removed: string[] }[];
  registry: Registry | undefined;
  registryFile: string;
  removedEntries: RegistryEntry[];
  /** Locale files whose locale is not in the configuration. They are deleted. */
  unconfiguredFiles: string[];
}

export interface PruneResult {
  /** Locale files whose stale keys were removed, with those keys. */
  catalogs: { file: string; removed: string[] }[];
  registryFile: string;
  /** `false` when no registry exists yet. Nothing is changed in that case. */
  registryFound: boolean;
  /** Registry entries removed because they were orphaned past the retention window. */
  removedEntries: RegistryEntry[];
  /** Locale files deleted because their locale is not in the configuration. */
  removedLocaleFiles: string[];
}

/**
 * Works out what {@link prune} would remove, without changing any file. The configuration must load, or this throws.
 *
 * @throws If the configuration is missing or invalid, or the retention is not a number of minutes, 0 or more.
 */
export async function planPrune(options: PruneOptions = {}): Promise<PrunePlan> {
  const { localesDir, registryFile, root } = resolveCatalogLocation(options);
  const onWarning = options.onWarning ?? consoleWarning;
  if (!existsSync(registryFile)) {
    return { catalogs: [], registry: undefined, registryFile, removedEntries: [], unconfiguredFiles: [] };
  }
  const retentionMinutes = options.retentionMinutes ?? DEFAULT_ORPHAN_RETENTION_MINUTES;
  if (!(retentionMinutes >= 0)) throw new Error("retentionMinutes must be a number of minutes, 0 or more");
  const config = await loadI18nConfig(root, { command: "build", mode: "production" });
  validateOptions(config);
  const configuredLocales = new Set([config.sourceLocale ?? "en", ...config.locales]);
  const registry = await loadRegistry(registryFile, onWarning);
  const removedEntries = pruneOrphans(registry, retentionMinutes);
  const activeIds = new Set(
    Object.values(registry.entries)
      .filter((entry) => entry.status === "active")
      .map((entry) => entry.id),
  );
  const unconfiguredFiles: string[] = [];
  const catalogs: PrunePlan["catalogs"] = [];
  for (const name of await listLocaleFiles(localesDir)) {
    const file = path.join(localesDir, name);
    if (!configuredLocales.has(path.basename(name, ".json"))) {
      unconfiguredFiles.push(file);
      continue;
    }
    const pruned = pruneLocaleFile(await readLocaleFile(file, onWarning), activeIds);
    if (pruned.removed.length > 0) catalogs.push({ file, pruned: pruned.file, removed: pruned.removed });
  }
  return { catalogs, registry, registryFile, removedEntries, unconfiguredFiles };
}

/**
 * Removes orphaned registry entries past the retention window, drops their keys from every locale file, and deletes
 * locale files for locales that are not in the plugin configuration (`vite-i18n.config.js` in `root`). The
 * configuration must load, or nothing is changed. Does nothing if no registry exists yet.
 *
 * @throws If the configuration is missing or invalid, or the retention is not a number of minutes, 0 or more.
 */
export async function prune(options: PruneOptions = {}): Promise<PruneResult> {
  const plan = await planPrune(options);
  const { registry, registryFile } = plan;
  if (registry === undefined) {
    return { catalogs: [], registryFile, registryFound: false, removedEntries: [], removedLocaleFiles: [] };
  }
  if (plan.removedEntries.length > 0) await saveRegistry(registryFile, registry);
  for (const file of plan.unconfiguredFiles) await rm(file);
  for (const catalog of plan.catalogs) await writeLocaleFile(catalog.file, catalog.pruned);
  return {
    catalogs: plan.catalogs.map(({ file, removed }) => ({ file, removed })),
    registryFile,
    registryFound: true,
    removedEntries: plan.removedEntries,
    removedLocaleFiles: plan.unconfiguredFiles,
  };
}
