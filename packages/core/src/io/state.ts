import type { Catalog, ExtractedMessage, Registry, ResolvedMessage } from "../types.js";
import { StampCache } from "./stamp-cache.js";
import { loadRegistry, readLocaleFile, saveRegistry, writeLocaleFile } from "./store.js";
import type { LocaleFile } from "./store.js";

/** Last extraction of one source file. The hash lets an unchanged file skip re-extraction. */
export interface ExtractionCacheEntry {
  hash: string;
  messages: ExtractedMessage[];
}

/** Extractions of the files read in one sync, with the messages in file order and the cache entries to keep. */
export interface ExtractionBatch {
  indexed: { file: string; messages: ExtractedMessage[] }[];
  nextExtractions: Map<string, ExtractionCacheEntry>;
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
  public catalogFiles: Record<string, string> = {};
  public catalogs = new Map<string, Catalog>();
  public extractions = new Map<string, ExtractionCacheEntry>();
  public fileMessages = new Map<string, ResolvedMessage[]>();
  public legacySidecarsRemoved = false;
  public readonly warnedFiles = new Set<string>();
  private readonly locales = new StampCache<LocaleFile>();
  private readonly registries = new StampCache<Registry>();

  /** Hash of an indexed file. Derived from `extractions`, so the two cannot diverge. */
  public hashOf(file: string): string | undefined {
    return this.extractions.get(file)?.hash;
  }

  public readLocale(file: string, warn: (message: string) => void): Promise<LocaleFile> {
    return this.locales.read(file, () => readLocaleFile(file, warn));
  }

  public readRegistry(file: string, warn: (message: string) => void): Promise<Registry> {
    return this.registries.read(file, () => loadRegistry(file, warn));
  }

  public async writeLocale(file: string, content: LocaleFile): Promise<void> {
    if (await this.locales.holds(file, content, sameLocale)) return;
    return this.locales.write(file, content, () => writeLocaleFile(file, content));
  }

  public writeRegistry(file: string, registry: Registry): Promise<void> {
    return this.registries.write(file, registry, () => saveRegistry(file, registry));
  }
}
