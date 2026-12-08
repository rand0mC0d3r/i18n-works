import type { SourceAdapter } from "./compiler/adapter.js";
import { astroAdapter } from "./compiler/astro.js";
import { svelteAdapter } from "./compiler/svelte.js";

/** Framework adapters that the umbrella package registers by default, so Svelte and Astro files work without setup. */
export const DEFAULT_ADAPTERS: readonly SourceAdapter[] = [svelteAdapter, astroAdapter];
