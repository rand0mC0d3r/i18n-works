import type { LocaleFile } from "../io/store.js";
import type { Catalog } from "../types.js";

/** One message in the side-by-side view. `left` and `right` are `undefined` where that language has no translation. */
export interface ComparisonRow {
  id: string;
  left: string | undefined;
  right: string | undefined;
  /** Source text recorded by either file, used as the reference for the translations. */
  source: string | undefined;
}

/** A language and its parsed `locales/<locale>.json`. */
export interface Language {
  file: LocaleFile;
  locale: string;
}

/** Looks up an ID with an own-property check, so IDs such as `constructor` never resolve to a prototype member. */
function lookup(catalog: Catalog, id: string): string | undefined {
  return Object.hasOwn(catalog, id) ? catalog[id] : undefined;
}

/** Builds the side-by-side rows: every message ID from either language, left-hand file order first. */
export function comparisonRows(left: LocaleFile, right: LocaleFile): ComparisonRow[] {
  const ids = new Set([...Object.keys(left.messages), ...Object.keys(right.messages)]);
  return [...ids].map((id) => ({
    id,
    left: lookup(left.messages, id),
    right: lookup(right.messages, id),
    source: lookup(left.sources, id) ?? lookup(right.sources, id),
  }));
}

/**
 * Number of distinct message IDs across all languages. It is the denominator for each language's progress, so a
 * language is complete when it has every ID that any language has.
 */
export function messageTotal(languages: Language[]): number {
  return new Set(languages.flatMap(({ file }) => Object.keys(file.messages))).size;
}

export const translatedCount = ({ file }: Language): number => Object.keys(file.messages).length;

/**
 * Gives the source language the text of every message that the other languages record in `sources`. The source file
 * stores only some messages, so without this its column and progress would look incomplete. Its own text still wins.
 */
export function withSourceText(languages: Language[], sourceLocale: string): Language[] {
  const sourceText = new Map<string, string>();
  for (const { file } of languages) {
    for (const [id, text] of Object.entries(file.sources)) if (!sourceText.has(id)) sourceText.set(id, text);
  }
  const fallback = Object.fromEntries(sourceText);
  return languages.map((language) =>
    language.locale === sourceLocale
      ? { ...language, file: { ...language.file, messages: { ...fallback, ...language.file.messages } } }
      : language,
  );
}
