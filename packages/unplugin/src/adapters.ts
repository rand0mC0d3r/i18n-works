import type { SourceAdapter } from "@i18n-works/compiler";
import { astroAdapter } from "@i18n-works/framework-astro";
import { svelteAdapter } from "@i18n-works/framework-svelte";
import { vueAdapter } from "@i18n-works/framework-vue";

/** Framework adapters that the umbrella package registers by default, so Svelte, Vue and Astro files work without setup. */
export const DEFAULT_ADAPTERS: readonly SourceAdapter[] = [svelteAdapter, vueAdapter, astroAdapter];
