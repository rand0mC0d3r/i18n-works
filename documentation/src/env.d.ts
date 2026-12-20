/// <reference types="i18n-works/client" />

declare module "virtual:i18n-works-localized-images" {
  import type { ImageMetadata } from "astro";
  export const localizedByBaseSrc: Map<string, ImageMetadata>;
}
