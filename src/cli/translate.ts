import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import { validateOptions } from "@i18n-works/core";
import type { SourceAdapter } from "@i18n-works/core";

import { DEFAULT_ADAPTERS } from "../adapters.js";
import { loadI18nConfig } from "../config-file.js";
import type { Reporter } from "../sync-report.js";
import { Syncer } from "../sync.js";
import { resolveCatalogLocation } from "./common.js";
import type { CatalogLocation } from "./common.js";

export interface TranslateOptions extends CatalogLocation {
  /** Source adapters for framework files, such as Svelte components, whose messages are translated. */
  adapters?: readonly SourceAdapter[];
}

export interface TranslateResult {
  /** Target locales whose translated text changed. Empty when every message was already translated. */
  changedLocales: string[];
  /** Warnings and errors the build would log, such as failed batches or ambiguous message IDs. */
  warnings: string[];
}

/** Reads every catalogue file in the directory as text, keyed by locale. A missing directory has no catalogues. */
async function readCatalogs(localesDir: string): Promise<Map<string, string>> {
  const names = await readdir(localesDir).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const entries = await Promise.all(
    names
      .filter((name) => name.endsWith(".json"))
      .map(
        async (name) => [path.basename(name, ".json"), await readFile(path.join(localesDir, name), "utf8")] as const,
      ),
  );
  return new Map(entries);
}

/**
 * Translates every missing or stale message in every configured locale, the same way the plugin does during a build:
 * the sources are indexed, only the messages without a current translation are sent to the provider, and the catalogues
 * and registry are written. Nothing is logged to the terminal, so it is safe to call while a browser is open.
 *
 * @throws If the configuration is missing or invalid, or a locale's translation fails. Locales that succeeded are
 *   already written when this throws.
 */
export async function translate(options: TranslateOptions = {}): Promise<TranslateResult> {
  const { root } = resolveCatalogLocation(options);
  const config: unknown = await loadI18nConfig(root, { command: "build", mode: "production" });
  validateOptions(config);
  const syncer = new Syncer(
    options.directory === undefined ? config : { ...config, directory: options.directory },
    options.adapters ?? DEFAULT_ADAPTERS,
  );
  syncer.attach({ command: "build", root });
  const localesDir = syncer.localesDir();
  const before = await readCatalogs(localesDir);
  const warnings: string[] = [];
  const report: Reporter = {
    error: (message) => {
      warnings.push(message);
    },
    info: () => undefined,
    warn: (message) => {
      warnings.push(message);
    },
  };
  await syncer.runSync(report);
  // A fresh syncer has no earlier state to diff against, so the catalogues on disk decide what changed.
  const after = await readCatalogs(localesDir);
  const changedLocales = [...after]
    .filter(([locale, text]) => locale !== syncer.sourceLocale && before.get(locale) !== text)
    .map(([locale]) => locale);
  return { changedLocales, warnings };
}
