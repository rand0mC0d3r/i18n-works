import { astroAdapter } from "@i18n-works/astro";
import type { SourceAdapter } from "@i18n-works/core";
import { svelteAdapter } from "@i18n-works/svelte";

/** Framework adapters that the umbrella package registers by default, so Svelte and Astro files work without setup. */
export const DEFAULT_ADAPTERS: readonly SourceAdapter[] = [svelteAdapter, astroAdapter];
