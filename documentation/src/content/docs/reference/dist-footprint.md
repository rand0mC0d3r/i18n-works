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
- **Installed `@i18n-works/*` `dist/` across all 48 permutations:** **163.35 KB – 178.86 KB**, collapsing into 13 distinct package sets.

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

Every permutation installs the **7-package base** (`i18n-works` + `core`, `compiler`, `runtime`, `providers`, `unplugin`, `cli`): **163.35 KB** across **36 files** (`89.59 KB` minified JS + `73.76 KB` `.d.ts`).

| Bundler                                              | Framework                  | Extra `@i18n-works/*` pkg(s) | Pkgs | Files | JS (KB) | `.d.ts` (KB) | Total `dist/` | Delta vs base |
| ---------------------------------------------------- | -------------------------- | ---------------------------- | ---: | ----: | ------: | -----------: | ------------: | ------------: |
| Vite, esbuild, Rollup, webpack, rspack, Bun          | React / TSX / JS           | —                            |    7 |    36 |   89.59 |        73.76 | **163.35 KB** |             — |
| Vite, esbuild, Rollup, webpack, rspack, Bun          | Svelte                     | `svelte`                     |    8 |    38 |   90.35 |        74.17 | **164.51 KB** |      +1.16 KB |
| Vite, esbuild, Rollup, webpack, rspack, Bun          | Astro                      | `astro`                      |    8 |    38 |   91.12 |        74.51 | **165.63 KB** |      +2.27 KB |
| Vite, esbuild, Rollup, webpack, rspack, Bun          | Vue                        | `vue`                        |    8 |    38 |   91.47 |        74.78 | **166.24 KB** |      +2.89 KB |
| Parcel 2                                             | React / TSX / JS           | `parcel`                     |    8 |    43 |   94.78 |        76.97 | **171.75 KB** |      +8.39 KB |
| Parcel 2                                             | Svelte                     | `parcel`, `svelte`           |    9 |    45 |   95.53 |        77.38 | **172.91 KB** |      +9.55 KB |
| Parcel 2                                             | Astro                      | `parcel`, `astro`            |    9 |    45 |   96.31 |        77.71 | **174.02 KB** |     +10.67 KB |
| Parcel 2                                             | Vue                        | `parcel`, `vue`              |    9 |    45 |   96.66 |        77.98 | **174.64 KB** |     +11.28 KB |
| Any bundler (`next`) or Turbopack + React / TSX / JS | Next.js / React / TSX / JS | `next`                       |    8 |    55 |   94.23 |        81.75 | **175.97 KB** |     +12.62 KB |
| Turbopack                                            | Svelte                     | `next`, `svelte`             |    9 |    57 |   94.98 |        82.15 | **177.13 KB** |     +13.78 KB |
| Any bundler _(overrides to Vite)_                    | AnalogJS                   | `analog`                     |    8 |    38 |  101.02 |        76.85 | **177.87 KB** |     +14.51 KB |
| Turbopack                                            | Astro                      | `next`, `astro`              |    9 |    57 |   95.76 |        82.49 | **178.25 KB** |     +14.90 KB |
| Turbopack                                            | Vue                        | `next`, `vue`                |    9 |    57 |   96.10 |        82.76 | **178.86 KB** |     +15.51 KB |

## What is inside each package's dist/

All 14 workspace packages build minified ESM outputs and `.d.ts` declarations through the shared `tsdown` configuration (`@i18n-works/next` and `@i18n-works/parcel` also ship `.cjs` / `.d.cts` loader shims):

| Package                     | Group    | Contents in `dist/`                                                                                                                                                        | Files | JS (KB) | `.d.ts` (KB) | Total `dist/` |
| --------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----: | ------: | -----------: | ------------: |
| `@i18n-works/core`          | Base     | Catalogue & registry engine, locale files, schemas, ICU validation, cost calculation (`index.js`, `index.d.ts`)                                                            |     2 |   19.53 |        26.04 |  **45.57 KB** |
| `@i18n-works/unplugin`      | Base     | Shared unplugin hooks, `BundlerRunner`, dev-server HMR, `virtual:i18n-works` codegen, config loaders (`index.js`, `index.d.ts`)                                            |     2 |   22.98 |        13.52 |  **36.50 KB** |
| `@i18n-works/cli`           | Base     | `browse`, `translate`, `prune`, `stats` CLI & programmatic API (`bin.js`, `index.js`, `run-*.js`, 2 `.d.ts`)                                                               |     5 |   22.83 |         7.02 |  **29.84 KB** |
| `@i18n-works/providers`     | Base     | Anthropic, Gemini, OpenAI-compatible, local, and fallback translation providers (`index.js`, `index.d.ts`)                                                                 |     2 |   11.42 |         9.49 |  **20.92 KB** |
| `@i18n-works/compiler`      | Base     | `oxc-parser` AST extractor, `MagicString` source rewriter, adapter contract (`index.js`, `index.d.ts`)                                                                     |     2 |    5.02 |         8.37 |  **13.39 KB** |
| `i18n-works`                | Base     | Thin umbrella re-exports for `.`, `./vite`, `./esbuild`, `./rollup`, `./webpack`, `./rspack`, `./bun`, `./runtime`, `./cli`, `./cli/bin`, plus `client.d.ts`               |    21 |    3.48 |         6.18 |   **9.66 KB** |
| `@i18n-works/runtime`       | Base     | Browser-safe (`es2022`) `formatMessage`, `formatAutoPluralMessage`, `createLocaleLoader`, `resolveLocale`, `tpick`, `unwrapDefault`                                        |     2 |    4.32 |         3.14 |   **7.47 KB** |
| `@i18n-works/analog`        | Optional | Dedicated Vite `post`-order plugin, Angular inline/external template extractor, compiled-JS remapper (`index.js`, `index.d.ts`)                                            |     2 |   11.43 |         3.09 |  **14.51 KB** |
| `@i18n-works/next`          | Optional | `withI18nWorks()` webpack wrapper, `turbopack` config helper, ESM + CJS loaders (`loader.cjs`, `runtime-loader.cjs`, `next-loader.js`), `virtual-runtime.js`, `runtime.js` |    19 |    4.64 |         7.98 |  **12.62 KB** |
| `@i18n-works/parcel`        | Optional | `i18nWorks()` `.parcelrc` helper + CJS `resolver.cjs`, `transformer.cjs`, shared `BundlerRunner` chunk                                                                     |     7 |    5.19 |         3.21 |   **8.39 KB** |
| `@i18n-works/vue`           | Optional | `.vue` SFC `<template>` and `<script>` source adapter (`index.js`, `index.d.ts`)                                                                                           |     2 |    1.88 |         1.01 |   **2.89 KB** |
| `@i18n-works/astro`         | Optional | `.astro` frontmatter and markup source adapter (`index.js`, `index.d.ts`)                                                                                                  |     2 |    1.53 |         0.74 |   **2.27 KB** |
| `@i18n-works/svelte`        | Optional | `.svelte` component source adapter (`index.js`, `index.d.ts`)                                                                                                              |     2 |    0.75 |         0.41 |   **1.16 KB** |
| `@i18n-works/cms-wordpress` | CMS      | Standalone browser-safe (`es2022`) WordPress REST API client (`index.js`, `index.d.ts`)                                                                                    |     2 |    2.12 |         2.06 |   **4.19 KB** |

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
