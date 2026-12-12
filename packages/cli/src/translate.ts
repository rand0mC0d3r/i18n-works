import { readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";

import { loadViteConfig } from "@i18n-works/bundler-vite";
import type { SourceAdapter } from "@i18n-works/compiler";
import { validateOptions } from "@i18n-works/core";
import { Syncer } from "@i18n-works/unplugin";
import type { Reporter } from "@i18n-works/unplugin";

import { resolveCatalogLocation } from "./common.js";
import type { CatalogLocation } from "./common.js";

export interface TranslateOptions extends CatalogLocation {
  /** Source adapters for framework files, such as Svelte components, whose messages are translated. */
  adapters?: readonly SourceAdapter[];
  /** Wipes every translation file except the base (source) language before running a full translation. */
  force?: boolean;
}

export interface TranslateResult {
  /** Target locales whose translated text changed. Empty when every message was already translated. */
  changedLocales: string[];
  /** Warnings and errors the build would log, such as failed batches or ambiguous message IDs. */
  warnings: string[];
}

/** Lists every `*.json` file name in `localesDir`, or an empty list when the directory does not exist. */
async function listJsonFiles(localesDir: string): Promise<string[]> {
  const names = await readdir(localesDir).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  return names.filter((name) => name.endsWith(".json"));
}

/** Reads every catalogue file in the directory as text, keyed by locale. A missing directory has no catalogues. */
async function readCatalogs(localesDir: string): Promise<Map<string, string>> {
  const names = await listJsonFiles(localesDir);
  const entries = await Promise.all(
    names.map(
      async (name) => [path.basename(name, ".json"), await readFile(path.join(localesDir, name), "utf8")] as const,
    ),
  );
  return new Map(entries);
}

/** Removes every translation catalogue file in `localesDir` except the base (`sourceLocale`) language. */
async function wipeTargetLocales(localesDir: string, sourceLocale: string): Promise<void> {
  const baseFile = `${sourceLocale}.json`;
  const names = await listJsonFiles(localesDir);
  await Promise.all(
    names.filter((name) => name !== baseFile).map((name) => rm(path.join(localesDir, name), { force: true })),
  );
}

/** Collects `warn` and `error` messages while discarding `info` output so the terminal view stays clean. */
function collectWarnings(): { report: Reporter; warnings: string[] } {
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
  return { report, warnings };
}

/**
 * Translates every missing or stale message in every configured locale, the same way the plugin does during a build:
 * the sources are indexed, only the messages without a current translation are sent to the provider, and the catalogues
 * and registry are written. When `force` is `true`, every translation file except the base (source) language is wiped
 * first so every configured target locale is translated from scratch. Nothing is logged to the terminal, so it is safe
 * to call while a browser is open.
 *
 * @throws If the configuration is missing or invalid, or a locale's translation fails. Locales that succeeded are
 *   already written when this throws.
 */
export async function translate(options: TranslateOptions = {}): Promise<TranslateResult> {
  const { root } = resolveCatalogLocation(options);
  const config: unknown = await loadViteConfig(root, { command: "build", mode: "production" });
  validateOptions(config);
  const force = options.force === true;
  const syncer = new Syncer(
    options.directory === undefined ? config : { ...config, directory: options.directory },
    options.adapters,
  );
  syncer.attach({ command: force ? "serve" : "build", root });
  const localesDir = syncer.localesDir();
  const { report, warnings } = collectWarnings();
  if (force) {
    await wipeTargetLocales(localesDir, syncer.sourceLocale);
    await syncer.runSync(report);
    const changedLocales = [...syncer.state.catalogs]
      .filter(([locale, messages]) => locale !== syncer.sourceLocale && Object.keys(messages).length > 0)
      .map(([locale]) => locale);
    return { changedLocales, warnings };
  }
  const before = await readCatalogs(localesDir);
  await syncer.runSync(report);
  // A fresh syncer has no earlier state to diff against, so the catalogues on disk decide what changed.
  const after = await readCatalogs(localesDir);
  const changedLocales = [...after]
    .filter(([locale, text]) => locale !== syncer.sourceLocale && before.get(locale) !== text)
    .map(([locale]) => locale);
  return { changedLocales, warnings };
}
