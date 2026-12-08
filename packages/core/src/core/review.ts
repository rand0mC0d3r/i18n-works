import { argumentProblems } from "../icu.js";
import type { Catalog, TranslationRequest } from "../types.js";

/** What the checks need to know about the locale being translated. */
export interface ReviewContext {
  /** Target locale. */
  locale: string;
  /** Language of the source strings. */
  sourceLocale: string;
  /** Run the heuristic checks: source leakage and suspicious length. The argument, ICU and empty checks always run. */
  validation: boolean;
}

/** A source must have at least this many letters before an unchanged translation counts as leaked. */
const MIN_LEAKED_LETTERS = 4;
/** Shorter sources are too brief for a length ratio to mean anything. */
const MIN_LENGTH_CHECKED = 10;
const MAX_LENGTH_RATIO = 3;
const MIN_LENGTH_DIVISOR = 6;

function normalize(text: string): string {
  return text.replaceAll(/\s+/gu, " ").trim().toLowerCase();
}

function languageOf(locale: string): string {
  return new Intl.Locale(locale).language;
}

function isPluralTemplate(text: string): boolean {
  return text.includes("{count") && text.includes(", plural,") && text.includes("other");
}

/** True when the translation is the source text unchanged, across two different languages. */
function leaksSource(source: string, text: string, review: ReviewContext): boolean {
  if (languageOf(review.locale) === languageOf(review.sourceLocale)) return false;
  const letters = [...source.matchAll(/\p{L}/gu)].length;
  return letters >= MIN_LEAKED_LETTERS && normalize(text) === normalize(source);
}

function outOfLength(source: string, text: string): boolean {
  const { length } = source.trim();
  if (length < MIN_LENGTH_CHECKED) return false;
  return text.length > length * MAX_LENGTH_RATIO || text.length * MIN_LENGTH_DIVISOR < length;
}

/**
 * Lists why a translation must be rejected, as short labels for the build report. An empty list accepts it. Auto-plural
 * templates must have plural branches, and every translation must keep its source's arguments.
 */
export function reviewTranslation(request: TranslationRequest, text: string, review: ReviewContext): string[] {
  if (!text.trim()) return ["empty"];
  const autoPlural = request.autoPlural === true;
  const reasons: string[] = [];
  if (autoPlural && !isPluralTemplate(text)) reasons.push("plural form");
  reasons.push(...argumentProblems(request.source, text, autoPlural ? ["count"] : []));
  if (review.validation) {
    if (leaksSource(request.source, text, review)) reasons.push("source text left as is");
    if (outOfLength(request.source, text)) reasons.push("length out of range");
  }
  return reasons;
}

/**
 * Counts the messages whose translation is also the translation of a message with a different source, such as two
 * distinct strings that came back as the same word. Identical translations of one source are not counted, because they
 * are often correct.
 */
export function countSharedTranslations(requests: TranslationRequest[], messages: Catalog): number {
  const groups = new Map<string, { count: number; sources: Set<string> }>();
  for (const request of requests) {
    const text = messages[request.id];
    if (typeof text !== "string") continue;
    const key = normalize(text);
    const group = groups.get(key) ?? { count: 0, sources: new Set<string>() };
    group.count += 1;
    group.sources.add(request.source);
    groups.set(key, group);
  }
  let shared = 0;
  for (const group of groups.values()) if (group.sources.size > 1) shared += group.count;
  return shared;
}
