export const SOURCE_LOCALE = "en";
export const LOCALES = [
  "en",
  "fr",
  "de",
  "nl",
  "pl",
  "cz",
  "cn",
  "br",
  "hi",
  "pt",
  "id",
  "ja",
  "ru",
  "es",
  "ko",
  "vi",
  "tr",
  "it",
  "ar",
  "uk",
];

/** @type {Record<string, string>} */
const BCP47_LOCALE_MAP = {
  cz: "cs",
  cn: "zh-CN",
  br: "pt-BR",
};

/**
 * Maps repository locale codes to valid BCP 47 language tags.
 *
 * @param {string} locale
 * @returns {string}
 */
export function toBcp47Locale(locale) {
  return BCP47_LOCALE_MAP[locale] ?? locale;
}
