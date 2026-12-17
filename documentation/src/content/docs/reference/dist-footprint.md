---
title: Dist & bundle footprint
description: Approximate package dist/, transitive node_modules, and shipped browser bundle sizes across all bundler, framework, and delivery-mode permutations.
icon: database
---

This page consolidates both the **shipped browser bundle (`dist/`) cost** (what users download) and the **installed package `dist/` and `node_modules` footprint** across all eight bundlers × six framework adapters (48 permutations from the [installation builder](../../getting-started/installation/)).

Measurements below reflect `i18n-works` `1.1.0` built with `tsdown`, with client bundle payloads measured using `esbuild --bundle --minify --target=es2022`.

At a glance:

- **Plain `t("...")` in `build` delivery:** **0 B** shipped runtime (calls compile to string literals).
- **`runtime` delivery:** **~38.2 KB min (~11.8 KB gzip)** for the shared `virtual:i18n-works` runtime + FormatJS ICU formatter, plus per-locale catalogue chunks.
- **Framework adapters (`svelte`, `vue`, `astro`, `analog`, `next`):** **0 B** added to client bundles (strictly build-time).
- **Installed `@i18n-works/*` `dist/` across all 48 permutations:** **168.85 KB – 185.48 KB**, collapsing into 13 distinct package sets.

## Shipped application dist/ (browser bundle cost)

All framework adapters and bundler plugins execute only at build time. What lands in your application's `dist/` depends almost entirely on [delivery mode](../../guides/delivery-modes/) and whether ICU interpolation or plurals are used:

| Scenario in app `dist/`                                           | What is inside the bundle                                                                                                                               |            Minified |                Gzip |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------: | ------------------: |
| **`build` delivery — plain `t("...")` only**                      | Rewritten directly to string literals (for example `"Hallo"`). No i18n-works code is emitted.                                                           |             **0 B** |             **0 B** |
| **`build` delivery — `tpick()` only**                             | Tree-shaken `tpick` helper from `@i18n-works/runtime`.                                                                                                  |         **0.52 KB** |         **0.30 KB** |
| **`build` delivery — `t(..., values)` (ICU)**                     | `formatMessage` + `intl-messageformat` + `@formatjs/icu-messageformat-parser` + `@formatjs/icu-skeleton-parser` + `@formatjs/fast-memoize`.             |        **34.46 KB** |        **10.38 KB** |
| **`build` delivery — `tt()` / auto-plural**                       | Same FormatJS stack + `formatAutoPluralMessage` heuristic wrapper.                                                                                      |        **36.40 KB** |        **11.16 KB** |
| **`runtime` delivery — standard (2 locales)**                     | Generated `virtual:i18n-works` glue (`lookup`, `setLocale`, `subscribe`, `createLocaleLoader`, `resolveLocale`, `loaders` map) + `@i18n-works/runtime`. |        **38.21 KB** |        **11.83 KB** |
| **`runtime` delivery — module-scope `persistLocale` (2 locales)** | Same as standard + `localStorage` persistence and top-level `await applyLocale(...)` bootstrap.                                                         |        **38.62 KB** |        **11.99 KB** |
| **`runtime` delivery — 10 locales**                               | Same as standard + 8 extra dynamic `import()` entries (~55 B min / ~7 B gzip per extra locale).                                                         |        **38.67 KB** |        **11.89 KB** |
| **Per-locale catalogue chunk (`runtime` mode)**                   | `{ "messages": { "<id>": "<text>" } }` JSON/JS chunk per locale.                                                                                        | Scales with strings | ~30–40% of raw JSON |

- **Why `runtime` delivery always includes ~34 KB min (~10.4 KB gzip) of ICU formatting:** The generated `virtual:i18n-works` module imports `formatMessage` and `formatAutoPluralMessage` for `lookup()` and `lookupAutoPlural()`, so `intl-messageformat` and its FormatJS parser are bundled even when an app only calls plain `t("...")` without variables. Without the ICU formatter, the loader/resolver glue itself is **1.12 KB min (0.53 KB gzip)**.
- **Catalogue chunk splitting by bundler:**
  - **Vite, Parcel 2, Turbopack (Next.js)** emit separate lazy-loaded chunks per locale out of the box, so browsers download only the active locale.
  - **esbuild, Rollup, webpack, rspack, Bun** emit the shared `virtual:i18n-works` module with `() => import("<locale>.json")` and split chunks according to your bundler configuration (for example, `splitting: true` with `outdir` in esbuild, or `output.dir` in Rollup).
- **`build` delivery scaling:** Plain strings add zero runtime overhead, while total output on disk or CDN scales as 1× full app bundle per built locale. Astro static pages without client islands ship **0 B** of JavaScript in `build` delivery.
- **Framework and production parity:** Framework adapters add **0 B** to client bundles (`@i18n-works/analog` runs with `order: "post"` after `@analogjs/vite-plugin-angular` and emits the same baked literals or `lookup()` calls). Production builds omit the dev-only `import.meta.hot` listener on all eight bundlers.

## Installed package dist/ by bundler and framework

Because `i18n-works` is a bundler-neutral umbrella package exposing `./vite`, `./esbuild`, `./rollup`, `./webpack`, `./rspack`, and `./bun`, all 48 bundler × framework permutations collapse into **13 distinct `@i18n-works/*` package sets**.

Every permutation installs the **8-package base** (`i18n-works` + `core`, `compiler`, `runtime`, `providers`, `build`, `unplugin`, `cli`): **168.85 KB** across **41 files** (`92.48 KB` minified JS + `76.36 KB` `.d.ts`).

| Bundler                                              | Framework                  | Extra `@i18n-works/*` pkg(s) | Pkgs | Files | JS (KB) | `.d.ts` (KB) | Total `dist/` | Delta vs base |
| ---------------------------------------------------- | -------------------------- | ---------------------------- | ---: | ----: | ------: | -----------: | ------------: | ------------: |
| Vite, esbuild, Rollup, webpack, rspack, Bun          | React / TSX / JS           | —                            |    8 |    41 |   92.48 |        76.36 | **168.85 KB** |             — |
| Vite, esbuild, Rollup, webpack, rspack, Bun          | Svelte                     | `svelte`                     |    9 |    43 |   93.25 |        76.78 | **170.04 KB** |      +1.19 KB |
| Vite, esbuild, Rollup, webpack, rspack, Bun          | Astro                      | `astro`                      |    9 |    43 |   94.05 |        77.13 | **171.18 KB** |      +2.33 KB |
| Vite, esbuild, Rollup, webpack, rspack, Bun          | Vue                        | `vue`                        |    9 |    43 |   94.40 |        77.40 | **171.81 KB** |      +2.96 KB |
| Parcel 2                                             | React / TSX / JS           | `parcel`                     |    9 |    49 |   97.52 |        80.35 | **177.88 KB** |      +9.03 KB |
| Parcel 2                                             | Svelte                     | `parcel`, `svelte`           |   10 |    51 |   98.29 |        80.77 | **179.06 KB** |     +10.21 KB |
| Parcel 2                                             | Astro                      | `parcel`, `astro`            |   10 |    51 |   99.09 |        81.12 | **180.20 KB** |     +11.36 KB |
| Parcel 2                                             | Vue                        | `parcel`, `vue`              |   10 |    51 |   99.44 |        81.39 | **180.83 KB** |     +11.99 KB |
| Any bundler (`next`) or Turbopack + React / TSX / JS | Next.js / React / TSX / JS | `next`                       |    9 |    61 |   97.28 |        85.25 | **182.52 KB** |     +13.67 KB |
| Turbopack                                            | Svelte                     | `next`, `svelte`             |   10 |    63 |   98.05 |        85.66 | **183.71 KB** |     +14.86 KB |
| Any bundler _(overrides to Vite)_                    | AnalogJS                   | `analog`                     |    9 |    44 |  104.11 |        80.23 | **184.35 KB** |     +15.50 KB |
| Turbopack                                            | Astro                      | `next`, `astro`              |   10 |    63 |   98.84 |        86.01 | **184.85 KB** |     +16.00 KB |
| Turbopack                                            | Vue                        | `next`, `vue`                |   10 |    63 |   99.20 |        86.28 | **185.48 KB** |     +16.63 KB |

## What is inside each package's dist/

All 15 workspace packages build minified ESM outputs and `.d.ts` declarations through the shared `tsdown` configuration (`@i18n-works/next` and `@i18n-works/parcel` also ship `.cjs` / `.d.cts` loader shims):

| Package                     | Group    | Contents in `dist/`                                                                                                                                                                       | Files | JS (KB) | `.d.ts` (KB) | Total `dist/` |
| --------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----: | ------: | -----------: | ------------: |
| `@i18n-works/core`          | Base     | Catalogue & registry engine, locale files, `defineConfig`, ICU validation, cost calculation (`index.js`, `index.d.ts`)                                                                    |     2 |   19.63 |        26.05 |  **45.69 KB** |
| `@i18n-works/build`         | Base     | Bundler-agnostic `Syncer`, `BundlerRunner`, dev-server HMR, `virtual:i18n-works` codegen, config loaders, adapter/runtime resolution (`index.js`, `index.d.ts`)                           |     2 |   21.39 |        14.17 |  **35.57 KB** |
| `@i18n-works/cli`           | Base     | `browse`, `translate`, `prune`, `stats` CLI & programmatic API (`bin.js`, `index.js`, `run-*.js`, 2 `.d.ts`)                                                                              |     5 |   23.37 |         7.18 |  **30.55 KB** |
| `@i18n-works/providers`     | Base     | Anthropic, Gemini, OpenAI-compatible, local, and fallback translation providers + response schemas (`index.js`, `index.d.ts`)                                                             |     2 |   12.09 |         9.72 |  **21.81 KB** |
| `@i18n-works/compiler`      | Base     | `oxc-parser` AST extractor, `MagicString` source rewriter, adapter contract (`index.js`, `index.d.ts`)                                                                                    |     2 |    5.14 |         8.57 |  **13.71 KB** |
| `i18n-works`                | Base     | Thin umbrella re-exports for `.`, `./compiler`, `./vite`, `./esbuild`, `./rollup`, `./webpack`, `./rspack`, `./bun`, `./runtime`, `./cli`, `./cli/bin`, plus `client.d.ts`                |    23 |    3.45 |         5.82 |   **9.27 KB** |
| `@i18n-works/runtime`       | Base     | Browser-safe (`es2022`) `formatMessage`, `formatAutoPluralMessage`, `createLocaleLoader`, `resolveLocale`, `tpick`, `unwrapDefault`, plus `client.d.ts`                                   |     3 |    4.43 |         3.93 |   **8.36 KB** |
| `@i18n-works/unplugin`      | Base     | Thin `unplugin` hook adapter (`createI18nWorksUnplugin`) delegating orchestration to `@i18n-works/build` (`index.js`, `index.d.ts`)                                                       |     2 |    2.98 |         0.91 |   **3.89 KB** |
| `@i18n-works/analog`        | Optional | Dedicated Vite `post`-order plugin, Angular inline/external template extractor, compiled-JS remapper (`index.js`, `index.d.ts`, `client.d.ts`)                                            |     3 |   11.63 |         3.87 |  **15.50 KB** |
| `@i18n-works/next`          | Optional | `withI18nWorks()` webpack wrapper, `turbopack` config helper, ESM + CJS loaders (`loader.cjs`, `runtime-loader.cjs`, `next-loader.js`), `virtual-runtime.js`, `runtime.js`, `client.d.ts` |    20 |    4.79 |         8.88 |  **13.67 KB** |
| `@i18n-works/parcel`        | Optional | `i18nWorks()` `.parcelrc` helper + CJS `resolver.cjs`, `transformer.cjs`, shared `BundlerRunner` chunk, `client.d.ts`                                                                     |     8 |    5.04 |         3.99 |   **9.03 KB** |
| `@i18n-works/vue`           | Optional | `.vue` SFC `<template>` and `<script>` source adapter (`index.js`, `index.d.ts`)                                                                                                          |     2 |    1.92 |         1.04 |   **2.96 KB** |
| `@i18n-works/astro`         | Optional | `.astro` frontmatter and markup source adapter (`index.js`, `index.d.ts`)                                                                                                                 |     2 |    1.57 |         0.76 |   **2.33 KB** |
| `@i18n-works/svelte`        | Optional | `.svelte` component source adapter (`index.js`, `index.d.ts`)                                                                                                                             |     2 |    0.77 |         0.42 |   **1.19 KB** |
| `@i18n-works/cms-wordpress` | CMS      | Standalone browser-safe (`es2022`) WordPress REST API client (`index.js`, `index.d.ts`)                                                                                                   |     2 |    2.17 |         2.11 |   **4.29 KB** |

## Transitive third-party node_modules footprint

While `@i18n-works/*` `dist/` totals stay under 180 KB, install-time `node_modules` size is dominated by third-party build-time dependencies:

- **Base `i18n-works` (~6.2–6.7 MB on a single OS/architecture, 17 third-party packages):**
  - `oxc-parser` (~3.14 MB JS/WASM/types) + one platform native binding `@oxc-parser/binding-*` (~1.8–2.3 MB) — roughly **80%** of install size.
  - FormatJS ICU stack (`@formatjs/icu-messageformat-parser` ~255 KB, `intl-messageformat` ~115 KB, `@formatjs/icu-skeleton-parser` ~38 KB, `@formatjs/fast-memoize` ~12 KB) — **~420 KB**.
  - Source maps & unplugin (`magic-string` + `@jridgewell/*` ~540 KB; `unplugin` + `picomatch` + `webpack-virtual-modules` + `@rolldown/pluginutils` ~255 KB).
- **`@i18n-works/parcel`:** adds direct dependencies on `@parcel/plugin` and `@parcel/source-map` (~4.05 MB, plus `@parcel/rust-*` ~55.6 MB transitively if not already shared with the project's `parcel` install).
- **Framework adapters (`svelte`, `vue`, `astro`, `analog`, `next`):** add **0** new third-party dependencies — they declare only peer dependencies on compilers the project already installs.

## See also

- [Packages](../packages/) — Package roles, exports, and internal dependency graph
- [Bundler matrix](../bundler-matrix/) — Supported versions, chunking, watch mode, and source maps per bundler
- [Framework support](../framework-support/) — Tested frameworks and delivery modes
- [Delivery modes](../../guides/delivery-modes/) — Choosing between `build` and `runtime` delivery
