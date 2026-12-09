import { IntlMessageFormat } from "intl-messageformat";
import type { MessageValues } from "intl-messageformat";

/** Values for the placeholders of an ICU message. */
export type { MessageValues } from "intl-messageformat";

/** Parser options shared with source extraction, so tags stay literal text. */
const ICU_PARSER_OPTIONS = { ignoreTag: true } as const;
const PLUGIN_PREFIX = "i18n-works";

/**
 * Bounded least-recently-used map. A hit moves the entry to the back, so the entry evicted first is the one used least
 * recently, and long-running dev servers stay bounded.
 */
class LruCache<V> {
  private readonly entries = new Map<string, V>();

  public constructor(private readonly limit: number) {}

  public get(key: string): undefined | V {
    const value = this.entries.get(key);
    if (value !== undefined) {
      this.entries.delete(key);
      this.entries.set(key, value);
    }
    return value;
  }

  public set(key: string, value: V): void {
    this.entries.delete(key);
    // Map iterates in insertion order, so the first key is the least recently used entry.
    if (this.entries.size >= this.limit) {
      const oldest = this.entries.keys().next();
      if (oldest.done !== true) this.entries.delete(oldest.value);
    }
    this.entries.set(key, value);
  }
}

/** Upper bound on cached parsed messages and auto-plural templates. */
const CACHE_LIMIT = 500;
/** Parsed formatters. `null` marks a message that failed to parse, so the failure is logged once. */
const formatters = new LruCache<IntlMessageFormat<MessageValues> | null>(CACHE_LIMIT);
/** Plural ICU templates built by {@link formatAutoPluralMessage}. `null` marks a message that needs no template. */
const autoPluralTemplates = new LruCache<null | string>(CACHE_LIMIT);

const EURO_COUNTRIES = new Set([
  "AT",
  "BE",
  "CY",
  "DE",
  "EE",
  "ES",
  "FI",
  "FR",
  "GR",
  "HR",
  "IE",
  "IT",
  "LT",
  "LU",
  "LV",
  "MT",
  "NL",
  "PT",
  "SI",
  "SK",
]);

function conjugateEnglishPrefix(prefix: string, singular: boolean): string {
  if (!/^There\s+/i.test(prefix)) return prefix;
  const replacements = singular
    ? { are: "is", do: "does", have: "has", were: "was" }
    : { does: "do", has: "have", is: "are", was: "were" };
  // Lookarounds treat ſ and the Kelvin sign as word characters, as the `u` flag did, without case-folding them to ASCII.
  return prefix.replaceAll(/(?<![\w\u017F\u212A])(are|is|have|has|were|was|do|does)(?![\w\u017F\u212A])/gi, (verb) => {
    const lower = verb.toLowerCase();
    const replacement = replacements[lower as keyof typeof replacements];
    if (replacement === undefined) return verb;
    if (verb === verb.toUpperCase()) return replacement.toUpperCase();
    if (verb[0] === verb[0].toUpperCase()) {
      return replacement[0].toUpperCase() + replacement.slice(1);
    }
    return replacement;
  });
}

function defaultCurrency(locale: string): string {
  const { region } = new Intl.Locale(locale).maximize();
  if (region !== undefined && EURO_COUNTRIES.has(region)) return "EUR";
  if (region === "GB") return "GBP";
  if (region === "JP") return "JPY";
  if (region === "CA") return "CAD";
  if (region === "AU") return "AUD";
  if (region === "CN") return "CNY";
  if (region === "IN") return "INR";
  return "USD";
}

function matchCase(word: string, result: string): string {
  if (word === word.toUpperCase()) return result.toUpperCase();
  if (word[0] === word[0].toUpperCase()) return result[0].toUpperCase() + result.slice(1);
  return result;
}

function numberFormats(message: string, locale: string): Record<string, Record<string, unknown>> {
  const formats: Record<string, Record<string, unknown>> = {};
  for (const match of message.matchAll(/\{[^,{}]+,\s*number,\s*([^{}]+)\}/gu)) {
    const style = match[1].trim();
    if (style === "currency") {
      formats["currency"] = { currency: defaultCurrency(locale), style: "currency" };
    } else if (/^[A-Z]{3}$/u.test(style)) formats[style] = { currency: style, style: "currency" };
  }
  return formats;
}

function pluralWord(word: string): string {
  const irregular: Record<string, string> = {
    child: "children",
    foot: "feet",
    goose: "geese",
    man: "men",
    mouse: "mice",
    person: "people",
    tooth: "teeth",
    woman: "women",
  };
  if (Object.hasOwn(irregular, word.toLowerCase())) {
    const plural = irregular[word.toLowerCase()];
    return matchCase(word, plural);
  }
  // Matching the lowercased word keeps the rules to ASCII letters. The `u` flag alone would make `ſ` match `s`.
  const lower = word.toLowerCase();
  if (/[^aeiou]y$/u.test(lower)) return word.slice(0, -1) + (word.endsWith("Y") ? "IES" : "ies");
  if (/(s|x|z|ch|sh)$/u.test(lower)) return `${word}es`;
  return `${word}s`;
}

function singularWord(word: string): string {
  const irregular: Record<string, string> = {
    children: "child",
    feet: "foot",
    geese: "goose",
    men: "man",
    mice: "mouse",
    people: "person",
    teeth: "tooth",
    women: "woman",
  };
  if (Object.hasOwn(irregular, word.toLowerCase())) {
    const singular = irregular[word.toLowerCase()];
    return matchCase(word, singular);
  }
  // Matching the lowercased word keeps the rules to ASCII letters, as in pluralWord.
  const lower = word.toLowerCase();
  if (/[^aeiou]ies$/u.test(lower)) return word.slice(0, -3) + (word.endsWith("IES") ? "Y" : "y");
  if (lower.endsWith("sses")) return word.slice(0, -2);
  if (lower.endsWith("ses")) {
    return /(uses|oses|ises|eses)$/u.test(lower) ? word.slice(0, -2) : word.slice(0, -1);
  }
  if (/(xes|zes|ches|shes)$/u.test(lower)) return word.slice(0, -2);
  if (lower.endsWith("s") && !lower.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function buildAutoPluralTemplate(message: string, locale: string): null | string {
  // The agreement rules below are English-only. Other locales use the plain template until a translation exists.
  if (locale.split(/[-_]/u)[0].toLowerCase() !== "en") return null;

  const [prefix, suffix] = message.split("{count}", 2);
  const word = suffix.match(/[A-Za-z][A-Za-z-]*\w*/u)?.[0];
  if (word === undefined) return null;
  const singular = singularWord(word);
  const nounPlural = pluralWord(singular);
  const singularSuffix = suffix.replace(word, singular);
  const pluralSuffix = suffix.replace(word, nounPlural);
  const trimmedPrefix = prefix.trim();
  const singularPrefix = conjugateEnglishPrefix(trimmedPrefix, true);
  const pluralPrefix = conjugateEnglishPrefix(trimmedPrefix, false);
  const zeroPrefix = pluralPrefix ? `${pluralPrefix} no` : "No";
  const onePhrase = `${singularPrefix} # ${singularSuffix.trim()}`.trim();
  const otherPhrase = `${pluralPrefix} # ${pluralSuffix.trim()}`.trim();
  const zeroPhrase = `${zeroPrefix} ${pluralSuffix.trim()}`.trim();
  return `{count, plural, =0 {${zeroPhrase}} one {${onePhrase}} other {${otherPhrase}}}`;
}

/** The plural template for a message and locale. It does not depend on the values, so it is built once and reused. */
function autoPluralTemplate(message: string, locale: string): null | string {
  const key = `${locale}\u0000${message}`;
  const cached = autoPluralTemplates.get(key);
  if (cached !== undefined) return cached;
  const template = buildAutoPluralTemplate(message, locale);
  autoPluralTemplates.set(key, template);
  return template;
}

/**
 * Formats an ICU MessageFormat string, such as `{count, plural, one {# file} other {# files}}`, for a locale. Messages
 * that fail to parse or are missing a value are logged and returned unformatted, so a bad translation never breaks the
 * page.
 */
export function formatMessage(message: string, locale: string, values: MessageValues): string {
  const key = `${locale}\u0000${message}`;
  let formatter = formatters.get(key);
  if (formatter === undefined) {
    try {
      const numberFormatsByStyle = numberFormats(message, locale);
      const formats = Object.keys(numberFormatsByStyle).length > 0 ? { number: numberFormatsByStyle } : undefined;
      formatter = new IntlMessageFormat(message, locale, formats, ICU_PARSER_OPTIONS);
    } catch (error) {
      formatters.set(key, null);
      console.warn(`${PLUGIN_PREFIX}: could not format "${message}" for "${locale}".`, error);
      return message;
    }
    formatters.set(key, formatter);
  }
  if (formatter === null) return message;
  try {
    // Without rich-text callbacks the result is a single string, but the type also allows an array of parts.
    return [formatter.format<string>(values)].flat().join("");
  } catch (error) {
    console.warn(`${PLUGIN_PREFIX}: could not format "${message}" for "${locale}".`, error);
    return message;
  }
}

/** Converts a plain count template used by `tt()` into a fallback ICU plural message. */
export function formatAutoPluralMessage(message: string, locale: string, values: MessageValues): string {
  if (!message.includes("{count}") || typeof values["count"] !== "number") {
    return formatMessage(message, locale, values);
  }
  return formatMessage(autoPluralTemplate(message, locale) ?? message, locale, values);
}
