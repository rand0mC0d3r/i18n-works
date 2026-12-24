/**
 * Estimated combined L1 (native) + L2 (working/conversational proficiency)
 * capability per country/territory for the 20 documentation locales in
 * `i18n-locales.mjs`.
 *
 * Values are approximate percentages (0–100) of the resident population able
 * to read/understand the language, compiled from general reference sources
 * (Eurobarometer, national censuses, Ethnologue, UN demographic estimates).
 * Population values (`popM`) are approximate millions for estimating reach.
 *
 * Note: For Portuguese, Brazilian Portuguese (`br`) and European Portuguese
 * (`pt`) are tracked separately under their primary regions so countries are
 * never double-counted in combined totals.
 */

export type LocaleCapabilityMap = Partial<Record<string, number>>;

export interface CountryCapability {
  /** Approximate resident population in millions. */
  popM: number;
  /** Estimated share (0–100) of residents who can use each locale code. */
  langs: LocaleCapabilityMap;
}

export const COVERAGE_THRESHOLDS = [10, 25, 50, 75] as const;
export type CoverageThreshold = (typeof COVERAGE_THRESHOLDS)[number];

export const DEFAULT_THRESHOLD: CoverageThreshold = 25;

/**
 * Keyed by ISO 3166-1 numeric code (zero-padded 3 digits) matching
 * `src/data/world-map-paths.json`, plus custom keys `NCY`, `SOL`, `XKX`.
 */
export const COUNTRY_CAPABILITIES: Record<string, CountryCapability> = {
  // North America & Caribbean
  "840": { popM: 335, langs: { en: 96, es: 18, fr: 2, cn: 1.5, vi: 0.5, ko: 0.4, hi: 0.4, ru: 0.3, ar: 0.4, de: 0.5 } }, // USA
  "124": { popM: 40, langs: { en: 87, fr: 30, cn: 4, hi: 1.5, es: 2, ar: 2, pt: 1, it: 1.5, de: 1, ru: 0.8 } }, // Canada
  "484": { popM: 129, langs: { es: 99, en: 13 } }, // Mexico
  "304": { popM: 0.06, langs: { en: 15 } }, // Greenland
  "084": { popM: 0.41, langs: { en: 63, es: 57 } }, // Belize
  "188": { popM: 5.2, langs: { es: 99, en: 11 } }, // Costa Rica
  "222": { popM: 6.4, langs: { es: 99, en: 5 } }, // El Salvador
  "320": { popM: 18, langs: { es: 93, en: 4 } }, // Guatemala
  "340": { popM: 10.6, langs: { es: 99, en: 5 } }, // Honduras
  "558": { popM: 7.0, langs: { es: 98, en: 4 } }, // Nicaragua
  "591": { popM: 4.5, langs: { es: 95, en: 14 } }, // Panama
  "044": { popM: 0.41, langs: { en: 96 } }, // Bahamas
  "192": { popM: 11.0, langs: { es: 99, en: 6 } }, // Cuba
  "214": { popM: 11.3, langs: { es: 99, en: 8 } }, // Dominican Rep.
  "332": { popM: 11.7, langs: { fr: 42, en: 4 } }, // Haiti
  "388": { popM: 2.8, langs: { en: 97 } }, // Jamaica
  "630": { popM: 3.2, langs: { es: 99, en: 20 } }, // Puerto Rico
  "780": { popM: 1.5, langs: { en: 97, es: 5 } }, // Trinidad and Tobago

  // South America
  "032": { popM: 46, langs: { es: 99, en: 15, it: 3 } }, // Argentina
  "068": { popM: 12.4, langs: { es: 88, en: 4 } }, // Bolivia
  "076": { popM: 216, langs: { br: 99, en: 5, es: 4, de: 1, ja: 0.5, it: 0.5 } }, // Brazil
  "152": { popM: 19.6, langs: { es: 99, en: 10 } }, // Chile
  "170": { popM: 52, langs: { es: 99, en: 5 } }, // Colombia
  "218": { popM: 18.2, langs: { es: 96, en: 4 } }, // Ecuador
  "238": { popM: 0.004, langs: { en: 99 } }, // Falkland Is.
  "328": { popM: 0.81, langs: { en: 92, hi: 2 } }, // Guyana
  "600": { popM: 6.8, langs: { es: 90, br: 10 } }, // Paraguay
  "604": { popM: 34, langs: { es: 94, en: 5 } }, // Peru
  "740": { popM: 0.62, langs: { nl: 65, en: 25, hi: 5 } }, // Suriname
  "858": { popM: 3.4, langs: { es: 99, en: 12, br: 4 } }, // Uruguay
  "862": { popM: 28.8, langs: { es: 99, en: 5 } }, // Venezuela

  // Western & Northern Europe
  "826": { popM: 68, langs: { en: 98, fr: 23, de: 9, es: 8, pl: 1, hi: 1.5, it: 2, ar: 0.6 } }, // UK
  "372": { popM: 5.3, langs: { en: 98, fr: 20, de: 7, pl: 2.5 } }, // Ireland
  "250": { popM: 68, langs: { fr: 98, en: 39, es: 13, de: 6, it: 5, ar: 4, pt: 2 } }, // France
  "276": { popM: 84, langs: { de: 98, en: 56, fr: 14, ru: 5, tr: 3.5, es: 4, it: 3, pl: 2 } }, // Germany
  "528": { popM: 17.9, langs: { nl: 98, en: 90, de: 71, fr: 29, es: 5, tr: 2, ar: 2 } }, // Netherlands
  "056": { popM: 11.7, langs: { nl: 59, fr: 45, en: 52, de: 22, es: 6, it: 5, ar: 3 } }, // Belgium
  "442": { popM: 0.67, langs: { fr: 98, de: 88, en: 66, pt: 16, it: 5 } }, // Luxembourg
  "040": { popM: 9.1, langs: { de: 98, en: 73, fr: 11, it: 8, tr: 3 } }, // Austria
  "756": { popM: 8.9, langs: { de: 69, fr: 38, en: 61, it: 15, pt: 3, es: 4 } }, // Switzerland
  "208": { popM: 5.9, langs: { en: 86, de: 47, fr: 9 } }, // Denmark
  "578": { popM: 5.5, langs: { en: 90, de: 20, fr: 5 } }, // Norway
  "752": { popM: 10.5, langs: { en: 89, de: 26, fr: 9, es: 6, ar: 3 } }, // Sweden
  "246": { popM: 5.6, langs: { en: 70, de: 18, fr: 5, ru: 2 } }, // Finland
  "352": { popM: 0.39, langs: { en: 94, de: 12 } }, // Iceland

  // Southern Europe
  "724": { popM: 48, langs: { es: 99, en: 22, fr: 12, pt: 2, de: 3, ar: 2 } }, // Spain
  "620": { popM: 10.5, langs: { pt: 99, en: 27, fr: 15, es: 12 } }, // Portugal
  "380": { popM: 59, langs: { it: 98, en: 34, fr: 16, es: 11, de: 5 } }, // Italy
  "300": { popM: 10.4, langs: { en: 51, fr: 9, de: 9, it: 8 } }, // Greece
  "196": { popM: 1.26, langs: { en: 73, tr: 18, fr: 12, ru: 6 } }, // Cyprus
  "NCY": { popM: 0.38, langs: { tr: 99, en: 35 } }, // N. Cyprus

  // Central & Eastern Europe
  "616": { popM: 37.6, langs: { pl: 99, en: 33, de: 19, ru: 18, uk: 4 } }, // Poland
  "203": { popM: 10.9, langs: { cz: 99, en: 27, de: 15, ru: 13, uk: 4 } }, // Czechia
  "703": { popM: 5.4, langs: { cz: 78, en: 26, de: 22, ru: 17, pl: 5 } }, // Slovakia
  "348": { popM: 9.6, langs: { en: 20, de: 18, fr: 3 } }, // Hungary
  "642": { popM: 19.0, langs: { en: 31, fr: 17, de: 5, it: 4, es: 3 } }, // Romania
  "100": { popM: 6.4, langs: { en: 25, ru: 23, tr: 9, de: 8 } }, // Bulgaria
  "705": { popM: 2.1, langs: { en: 59, de: 42, it: 15, fr: 4 } }, // Slovenia
  "191": { popM: 3.85, langs: { en: 49, de: 34, it: 14 } }, // Croatia
  "070": { popM: 3.2, langs: { en: 25, de: 15 } }, // Bosnia and Herz.
  "688": { popM: 6.6, langs: { en: 40, de: 12, ru: 8 } }, // Serbia
  "499": { popM: 0.62, langs: { en: 32, ru: 8 } }, // Montenegro
  "XKX": { popM: 1.77, langs: { en: 25, de: 15, tr: 3 } }, // Kosovo
  "807": { popM: 1.83, langs: { en: 35, de: 8 } }, // North Macedonia
  "008": { popM: 2.76, langs: { en: 26, it: 28, de: 5 } }, // Albania
  "498": { popM: 2.5, langs: { ru: 68, en: 16, fr: 8, uk: 6 } }, // Moldova
  "804": { popM: 37, langs: { uk: 96, ru: 83, en: 18, pl: 5, de: 4 } }, // Ukraine
  "112": { popM: 9.2, langs: { ru: 95, uk: 3, en: 12, pl: 4 } }, // Belarus
  "643": { popM: 144, langs: { ru: 99, en: 11, de: 3, uk: 2 } }, // Russia
  "233": { popM: 1.36, langs: { ru: 67, en: 50, de: 11 } }, // Estonia
  "428": { popM: 1.88, langs: { ru: 81, en: 46, de: 14 } }, // Latvia
  "440": { popM: 2.87, langs: { ru: 80, en: 38, pl: 15, de: 14 } }, // Lithuania

  // Caucasus & Central Asia
  "268": { popM: 3.7, langs: { ru: 60, en: 20, tr: 5 } }, // Georgia
  "051": { popM: 2.8, langs: { ru: 74, en: 15 } }, // Armenia
  "031": { popM: 10.1, langs: { ru: 52, tr: 35, en: 12 } }, // Azerbaijan
  "398": { popM: 19.8, langs: { ru: 85, en: 10, tr: 3 } }, // Kazakhstan
  "417": { popM: 7.1, langs: { ru: 52, en: 6 } }, // Kyrgyzstan
  "762": { popM: 10.1, langs: { ru: 26, en: 4 } }, // Tajikistan
  "795": { popM: 6.5, langs: { ru: 28, tr: 6 } }, // Turkmenistan
  "860": { popM: 36, langs: { ru: 45, en: 5 } }, // Uzbekistan

  // Middle East & North Africa
  "792": { popM: 85, langs: { tr: 99, en: 17, ar: 5, de: 3 } }, // Turkey
  "364": { popM: 89, langs: { en: 12, ar: 6, tr: 4 } }, // Iran
  "368": { popM: 45, langs: { ar: 82, en: 11, tr: 3 } }, // Iraq
  "760": { popM: 23, langs: { ar: 92, en: 9, fr: 5 } }, // Syria
  "422": { popM: 5.3, langs: { ar: 98, fr: 40, en: 40 } }, // Lebanon
  "400": { popM: 11.3, langs: { ar: 99, en: 45 } }, // Jordan
  "376": { popM: 9.8, langs: { en: 85, ar: 30, ru: 18, fr: 4 } }, // Israel
  "275": { popM: 5.1, langs: { ar: 99, en: 28 } }, // Palestine
  "682": { popM: 37, langs: { ar: 95, en: 35, hi: 12 } }, // Saudi Arabia
  "887": { popM: 34, langs: { ar: 99, en: 6 } }, // Yemen
  "512": { popM: 4.6, langs: { ar: 85, en: 40, hi: 18 } }, // Oman
  "784": { popM: 9.5, langs: { ar: 65, en: 78, hi: 38 } }, // UAE
  "634": { popM: 2.7, langs: { ar: 70, en: 75, hi: 30 } }, // Qatar
  "414": { popM: 4.3, langs: { ar: 85, en: 55, hi: 20 } }, // Kuwait
  "818": { popM: 112, langs: { ar: 99, en: 28, fr: 5 } }, // Egypt
  "434": { popM: 6.9, langs: { ar: 99, en: 12, it: 3 } }, // Libya
  "788": { popM: 12.5, langs: { ar: 99, fr: 52, en: 16 } }, // Tunisia
  "012": { popM: 45.6, langs: { ar: 95, fr: 33, en: 7 } }, // Algeria
  "504": { popM: 37.8, langs: { ar: 94, fr: 33, en: 14, es: 5 } }, // Morocco
  "732": { popM: 0.59, langs: { ar: 95, es: 8, fr: 10 } }, // W. Sahara
  "478": { popM: 4.9, langs: { ar: 86, fr: 18 } }, // Mauritania

  // Sub-Saharan Africa
  "729": { popM: 48, langs: { ar: 78, en: 8 } }, // Sudan
  "728": { popM: 11.1, langs: { en: 35, ar: 25 } }, // S. Sudan
  "148": { popM: 18.3, langs: { ar: 55, fr: 18 } }, // Chad
  "562": { popM: 27, langs: { fr: 13, ar: 5 } }, // Niger
  "466": { popM: 23, langs: { fr: 17 } }, // Mali
  "686": { popM: 17.8, langs: { fr: 29, en: 4 } }, // Senegal
  "270": { popM: 2.7, langs: { en: 40, fr: 4 } }, // Gambia
  "624": { popM: 2.1, langs: { pt: 27, fr: 12 } }, // Guinea-Bissau
  "324": { popM: 14.2, langs: { fr: 25 } }, // Guinea
  "694": { popM: 8.8, langs: { en: 50 } }, // Sierra Leone
  "430": { popM: 5.4, langs: { en: 75 } }, // Liberia
  "384": { popM: 29, langs: { fr: 38, en: 4 } }, // Côte d'Ivoire
  "854": { popM: 23, langs: { fr: 24 } }, // Burkina Faso
  "288": { popM: 34, langs: { en: 67, fr: 4 } }, // Ghana
  "768": { popM: 9.1, langs: { fr: 40 } }, // Togo
  "204": { popM: 13.7, langs: { fr: 34 } }, // Benin
  "566": { popM: 224, langs: { en: 53, ar: 3 } }, // Nigeria
  "120": { popM: 28.6, langs: { fr: 41, en: 28 } }, // Cameroon
  "140": { popM: 5.7, langs: { fr: 28 } }, // Central African Rep.
  "226": { popM: 1.7, langs: { es: 68, fr: 18, pt: 4 } }, // Eq. Guinea
  "266": { popM: 2.4, langs: { fr: 66 } }, // Gabon
  "178": { popM: 6.1, langs: { fr: 58 } }, // Congo
  "180": { popM: 102, langs: { fr: 51, en: 4 } }, // Dem. Rep. Congo
  "024": { popM: 36.7, langs: { pt: 71, fr: 3 } }, // Angola
  "516": { popM: 2.6, langs: { en: 56, de: 2 } }, // Namibia
  "072": { popM: 2.7, langs: { en: 40 } }, // Botswana
  "710": { popM: 60, langs: { en: 45, nl: 13 } }, // South Africa (note: Afrikaans shares partial intelligibility with Dutch)
  "426": { popM: 2.3, langs: { en: 32 } }, // Lesotho
  "748": { popM: 1.2, langs: { en: 35 } }, // eSwatini
  "508": { popM: 33.9, langs: { pt: 50, en: 6 } }, // Mozambique
  "716": { popM: 16.7, langs: { en: 50 } }, // Zimbabwe
  "894": { popM: 20.6, langs: { en: 45 } }, // Zambia
  "454": { popM: 21, langs: { en: 28 } }, // Malawi
  "834": { popM: 67, langs: { en: 16 } }, // Tanzania
  "404": { popM: 55, langs: { en: 48 } }, // Kenya
  "800": { popM: 48.6, langs: { en: 40 } }, // Uganda
  "646": { popM: 14.1, langs: { fr: 12, en: 18 } }, // Rwanda
  "108": { popM: 13.2, langs: { fr: 12, en: 4 } }, // Burundi
  "231": { popM: 126, langs: { en: 12, ar: 3 } }, // Ethiopia
  "232": { popM: 3.7, langs: { ar: 20, en: 10, it: 3 } }, // Eritrea
  "262": { popM: 1.1, langs: { fr: 48, ar: 45 } }, // Djibouti
  "706": { popM: 18.1, langs: { ar: 22, en: 8 } }, // Somalia
  "SOL": { popM: 4.5, langs: { ar: 22, en: 12 } }, // Somaliland
  "450": { popM: 30, langs: { fr: 26, en: 4 } }, // Madagascar

  // South Asia
  "356": { popM: 1428, langs: { hi: 57, en: 15 } }, // India
  "586": { popM: 240, langs: { en: 32, hi: 25, ar: 4 } }, // Pakistan (note: spoken Hindi/Urdu high mutual intelligibility)
  "050": { popM: 173, langs: { en: 18, hi: 10 } }, // Bangladesh
  "524": { popM: 30.9, langs: { hi: 35, en: 20 } }, // Nepal
  "064": { popM: 0.79, langs: { en: 32, hi: 12 } }, // Bhutan
  "144": { popM: 22, langs: { en: 24 } }, // Sri Lanka
  "004": { popM: 42, langs: { en: 6 } }, // Afghanistan

  // East Asia
  "156": { popM: 1411, langs: { cn: 92, en: 4, ja: 0.5, ko: 0.3 } }, // China
  "158": { popM: 23.4, langs: { cn: 96, en: 30, ja: 6 } }, // Taiwan
  "496": { popM: 3.4, langs: { ru: 38, en: 16, cn: 5, ko: 3 } }, // Mongolia
  "392": { popM: 124, langs: { ja: 99, en: 14, cn: 2, ko: 1 } }, // Japan
  "410": { popM: 51.7, langs: { ko: 99, en: 25, ja: 4, cn: 3 } }, // South Korea
  "408": { popM: 26, langs: { ko: 99 } }, // North Korea

  // Southeast Asia
  "704": { popM: 99, langs: { vi: 96, en: 16, cn: 2, fr: 1, ja: 1, ko: 1 } }, // Vietnam
  "764": { popM: 71.8, langs: { en: 27, cn: 5 } }, // Thailand
  "116": { popM: 16.9, langs: { en: 15, vi: 3, fr: 2, cn: 2 } }, // Cambodia
  "418": { popM: 7.6, langs: { vi: 6, en: 8, fr: 3 } }, // Laos
  "104": { popM: 54.6, langs: { en: 8, cn: 2 } }, // Myanmar
  "458": { popM: 34.3, langs: { en: 62, id: 75, cn: 26 } }, // Malaysia (Malay closely intelligible with Indonesian)
  "096": { popM: 0.45, langs: { en: 68, id: 70, cn: 12 } }, // Brunei
  "360": { popM: 277, langs: { id: 94, en: 12, cn: 1 } }, // Indonesia
  "626": { popM: 1.36, langs: { id: 45, pt: 32, en: 12 } }, // Timor-Leste
  "608": { popM: 117, langs: { en: 64, es: 2 } }, // Philippines

  // Oceania
  "036": { popM: 26.6, langs: { en: 96, cn: 5, it: 2, vi: 1.5, ar: 1.5, hi: 2, fr: 2 } }, // Australia
  "554": { popM: 5.2, langs: { en: 96, cn: 3, hi: 2 } }, // New Zealand
  "598": { popM: 10.3, langs: { en: 50 } }, // Papua New Guinea
  "242": { popM: 0.93, langs: { en: 85, hi: 32 } }, // Fiji
  "090": { popM: 0.74, langs: { en: 40 } }, // Solomon Is.
  "548": { popM: 0.33, langs: { en: 62, fr: 32 } }, // Vanuatu
  "540": { popM: 0.29, langs: { fr: 94, en: 12 } }, // New Caledonia
};

export interface LocaleCoverageSummary {
  code: string;
  countriesCovered: number;
  estimatedPeopleM: number;
}

export function getCoverageStats(
  locale: string,
  threshold: CoverageThreshold,
  countryIds: string[],
): { coveredCountries: number; totalCountries: number; estimatedPeopleM: number } {
  let coveredCountries = 0;
  let estimatedPeopleM = 0;

  for (const id of countryIds) {
    const entry = COUNTRY_CAPABILITIES[id];
    if (!entry) continue;
    if (locale === "all") {
      let maxShare = 0;
      for (const share of Object.values(entry.langs)) {
        if (typeof share === "number" && share > maxShare) maxShare = share;
      }
      if (maxShare >= threshold) {
        coveredCountries += 1;
      }
      estimatedPeopleM += (entry.popM * maxShare) / 100;
    } else {
      const share = entry.langs[locale] ?? 0;
      if (share >= threshold) {
        coveredCountries += 1;
      }
      estimatedPeopleM += (entry.popM * share) / 100;
    }
  }

  return {
    coveredCountries,
    totalCountries: countryIds.length,
    estimatedPeopleM: Math.round(estimatedPeopleM),
  };
}
