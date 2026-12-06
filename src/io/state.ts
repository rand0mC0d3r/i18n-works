import type { Catalog, ExtractedMessage, Registry, ResolvedMessage } from "../types.js";
import { StampCache } from "./stamp-cache.js";
import { loadRegistry, type LocaleFile, readLocaleFile, saveRegistry, writeLocaleFile } from "./store.js";

/** Last extraction of one source file. The hash lets an unchanged file skip re-extraction. */
export interface ExtractionCacheEntry {
  hash: string;
  messages: ExtractedMessage[];
}

/** Two catalogues are the same when they hold the same keys with the same text. */
export function sameCatalog(a: Catalog | undefined, b: Catalog): boolean {
  if (!a) return false;
  const keys = Object.keys(b);
  return keys.length === Object.keys(a).length && keys.every((key) => a[key] === b[key]);
}

function sameLocale(a: LocaleFile, b: LocaleFile): boolean {
  return sameCatalog(a.messages, b.messages) && sameCatalog(a.sources, b.sources);
}

/**
 * Everything the plugin remembers between syncs: the source index, the compiled catalogues and the caches for files
 * read from disk. Files are cached by their stamp, so a locale or registry file edited outside the plugin is read again
 * on the next sync.
 */
export class IndexState {
  catalogFiles: Record<string, string> = {};
  catalogs = new Map<string, Catalog>();
  extractions = new Map<string, ExtractionCacheEntry>();
  fileMessages = new Map<string, ResolvedMessage[]>();
  legacySidecarsRemoved = false;
  readonly warnedFiles = new Set<string>();
  private readonly locales = new StampCache<LocaleFile>();
  private readonly registries = new StampCache<Registry>();

  /** Hash of an indexed file. Derived from `extractions`, so the two cannot diverge. */
  hashOf(file: string): string | undefined {
    return this.extractions.get(file)?.hash;
  }

  readLocale(file: string, warn: (message: string) => void): Promise<LocaleFile> {
    return this.locales.read(file, () => readLocaleFile(file, warn));
  }

  readRegistry(file: string, warn: (message: string) => void): Promise<Registry> {
    return this.registries.read(file, () => loadRegistry(file, warn));
  }

  async writeLocale(file: string, content: LocaleFile): Promise<void> {
    if (await this.locales.holds(file, content, sameLocale)) return;
    return this.locales.write(file, content, () => writeLocaleFile(file, content));
  }

  writeRegistry(file: string, registry: Registry): Promise<void> {
    return this.registries.write(file, registry, () => saveRegistry(file, registry));
  }
}
