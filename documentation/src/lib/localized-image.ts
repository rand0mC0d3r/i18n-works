import type { ImageMetadata } from "astro";
import { localizedByBaseSrc } from "virtual:i18n-works-localized-images";

import { SOURCE_LOCALE } from "./i18n-locales.mjs";

/**
 * Resolves a diagram `ImageMetadata` to the localized variant for `activeLocale` under
 * `src/assets/i18n-works/localized/<locale>/`, falling back to the English `src` if none exists.
 */
export async function resolveLocalizedImage(
  src: ImageMetadata,
  locale = process.env.I18N_WORKS_LOCALE || SOURCE_LOCALE,
): Promise<ImageMetadata> {
  if (locale === SOURCE_LOCALE) return src;
  return localizedByBaseSrc.get(src.src) ?? src;
}
