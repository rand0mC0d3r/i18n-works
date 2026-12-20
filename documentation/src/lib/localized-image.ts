import type { ImageMetadata } from "astro";

import { SOURCE_LOCALE } from "./i18n-locales.mjs";

const BASE_PREFIX = "../assets/i18n-works/";
const LOCALIZED_PREFIX = "../assets/i18n-works/localized/";

const rootBaseImages = import.meta.glob<{ default: ImageMetadata }>("../assets/i18n-works/*.jpg", {
  eager: true,
});
const installBaseImages = import.meta.glob<{ default: ImageMetadata }>("../assets/i18n-works/installation/*.jpg", {
  eager: true,
});
const localizedImages = import.meta.glob<{ default: ImageMetadata }>("../assets/i18n-works/localized/**/*.jpg");

const REL_PATH_BY_SRC = new Map<string, string>();
for (const [key, mod] of [...Object.entries(rootBaseImages), ...Object.entries(installBaseImages)]) {
  if (key.startsWith(BASE_PREFIX)) {
    REL_PATH_BY_SRC.set(mod.default.src, key.slice(BASE_PREFIX.length));
  }
}

/**
 * Resolves a diagram `ImageMetadata` to the localized variant for `activeLocale` under
 * `src/assets/i18n-works/localized/<locale>/`, falling back to the English `src` if none exists.
 */
export async function resolveLocalizedImage(
  src: ImageMetadata,
  locale = process.env.I18N_WORKS_LOCALE || SOURCE_LOCALE,
): Promise<ImageMetadata> {
  if (locale === SOURCE_LOCALE) return src;
  const relPath = REL_PATH_BY_SRC.get(src.src);
  if (relPath === undefined) return src;
  const loader = localizedImages[`${LOCALIZED_PREFIX}${locale}/${relPath}`];
  if (loader === undefined) return src;
  const mod = await loader();
  return mod.default;
}
