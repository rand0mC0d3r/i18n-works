---
title: Framework support
description: Which frameworks, Vite versions and delivery modes i18n-works supports, and the minimal and latest versions it was tested with.
---

Each row below is a real project that installs packed copies of the packages in this release, runs `vite build` or `astro build`, and checks the output for translated text. Only the combinations listed here were tested. Anything else is untested, even when the peer ranges allow it.

For the five bundler integrations, what each one supports and how it is tested, see the [Bundler matrix](../bundler-matrix/).

## Where it runs

| Requirement      | Supported                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bundler          | Vite 4.4.0 or later (tested 4.4 to 8.x), esbuild 0.17.0 or later through `@i18n-works/bundler-esbuild`, Rollup 4.0.0 or later through `@i18n-works/bundler-rollup` (tested against 4.70), webpack 5.61.0 or later through `@i18n-works/bundler-webpack` (tested against 5.113; earlier 5.x releases fail on Node 17+ because they hash with MD4), rspack 2.0.0 or later through `@i18n-works/bundler-rspack` (tested against 2.3.7), or Bun 1.2.22 or later through `@i18n-works/bundler-bun` (its `Bun.build` API). Next.js is not supported. |
| Node.js          | 22.18 or later. CI runs the tests on 22.18, 24 and 26, and builds consumer apps on each of them.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Source files     | `.tsx`, `.jsx`, `.ts` and `.js` for every platform, plus `.svelte`, `.vue` and `.astro` for those frameworks. The default `include` is `src/**/*.{tsx,jsx,ts,js,svelte,vue,astro}`.                                                                                                                                                                                                                                                                                                                                                            |
| Platforms        | React, Preact, Svelte, Solid, Astro, TanStack Start, React Router 8, Lit, Web Components and plain TypeScript. Vue is supported through the Vue adapter.                                                                                                                                                                                                                                                                                                                                                                                       |
| Server rendering | TanStack Start and React Router 8 server bundles and Astro output are checked at build time for translated text. Runtime switching on the server is not tested.                                                                                                                                                                                                                                                                                                                                                                                |

## Tested combinations

| Framework        | Minimal tested                                                            | Latest tested                                                                                                                 | Build delivery              | Runtime delivery                 |
| ---------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------- |
| React            | `react` 19.0.0, `@vitejs/plugin-react` 6.0.0, `vite` 8.0.0                | `react` 19.3.1, `@vitejs/plugin-react` 6.3.1, `vite` 8.4.1                                                                    | Passes (minimal and latest) | Builds (minimal only, see below) |
| Svelte           | `svelte` 5.46.4, `@sveltejs/vite-plugin-svelte` 7.0.0, `vite` 8.0.0       | `svelte` 5.60.2, `@sveltejs/vite-plugin-svelte` 7.3.3, `vite` 8.4.2                                                           | Passes (minimal and latest) | Builds (minimal and latest)      |
| Vue              | `vue` 3.5.47, `@vitejs/plugin-vue` 6.1.1, `vite` 8.4.2                    | `vue` 3.5.47, `@vitejs/plugin-vue` 6.1.1, `vite` 8.4.2                                                                        | Passes (latest)             | Builds (latest)                  |
| Solid            | `solid-js` 1.9.16, `vite-plugin-solid` 2.11.17, `vite` 8.0.0              | `solid-js` 1.9.20, `vite-plugin-solid` 2.11.17, `vite` 8.4.2                                                                  | Passes (minimal and latest) | Builds (minimal and latest)      |
| Preact           | `preact` 10.5.2, `@preact/preset-vite` 2.5.0, `vite` 4.4.0                | `preact` 11.3.0, `@preact/preset-vite` 2.10.6, `vite` 8.4.2                                                                   | Passes (minimal and latest) | Builds (minimal and latest)      |
| TanStack Start   | Not tested                                                                | `@tanstack/react-start` 1.170.1, `@tanstack/react-router` 1.171.0, `react` 19.3.1, `@vitejs/plugin-react` 6.3.1, `vite` 8.4.2 | Passes (latest)             | Builds (latest)                  |
| React Router 8   | Not tested                                                                | `react-router` 8.5.3, `@react-router/dev` 8.5.3, `react` 19.3.1, `vite` 8.4.2                                                 | Passes (latest)             | Builds (latest)                  |
| Lit              | Not tested                                                                | `lit` 3.3.3, `vite` 8.4.2, `typescript` 7.0.2                                                                                 | Passes (latest)             | Builds (latest)                  |
| Web Components   | Not tested                                                                | `vite` 8.4.2, `typescript` 7.0.2                                                                                              | Passes (latest)             | Builds (latest)                  |
| Plain TypeScript | Not tested                                                                | `vite` 8.4.2, `typescript` 7.0.2                                                                                              | Passes (latest)             | Builds (latest)                  |
| Astro            | `astro` 7.0.0, `@astrojs/compiler` 4.0.0 (`vite` 8.4.1 resolved by Astro) | `astro` 7.4.14, `@astrojs/compiler` 4.0.0, `vite` 8.4.1                                                                       | Passes (minimal and latest) | Not verified                     |

Runtime delivery cells mean the runtime build completes and moves each locale into its own catalogue, so the main bundle does not contain the translated text. The runtime switcher was opened in a browser only for Preact, at its minimal and latest versions. For the other frameworks, check it in your own app before relying on it.

Node.js 22.18, 24 and 26 are the tested versions. The [compatibility matrix](../../contributing/test-coverage-and-release/#compatibility-matrix) lists the Vite, Svelte and Astro versions tested on each. Node 22.12 to 22.17 cannot load the TypeScript build config (`tsdown.config.ts`), so the package cannot be built from source there. Node 22.12 runs the tests and the example builds, but it is not a supported floor. The React Router 8 example needs Node.js 22.22 or later.

## Combinations that are not tested

For why each minimum version is the lowest that works, and which releases fail, see [Version notes](../version-notes/).

- Two frameworks in one project, such as React and Svelte together.
- Runtime delivery in Astro. Astro components render on the server, so runtime switching needs a client island, which has not been built.
- Minimal versions of TanStack Start, React Router 8, Lit, Web Components and plain TypeScript. Only the latest versions in the table were tested.
- Frameworks and bundlers not listed above, such as Qwik and Next.js.

## Examples

The repository contains one example per framework or platform. Each one installs the local `i18n-works` package with `file:../..`, so run `bun run build` in the repository root first. The package's `@i18n-works/*` dependencies come from npm at the same version, so the examples need that version to be published.

| Framework        | Example                                                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| React            | [`examples/framework-react/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-react) (uses hosted providers)                                |
| Svelte           | [`examples/framework-svelte/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-svelte) (offline fake provider)                              |
| Vue              | [`examples/framework-vue/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-vue) (offline fake provider)                                    |
| Solid            | [`examples/framework-solid/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-solid) (offline fake provider)                                |
| Preact           | [`examples/framework-preact/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-preact) (offline fake provider)                              |
| TanStack Start   | [`examples/framework-tanstack-start/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-tanstack-start) (committed translations, no API key) |
| React Router 8   | [`examples/framework-react-router/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-react-router) (committed translations, no API key)     |
| Lit              | [`examples/framework-lit/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-lit) (committed translations, no API key)                       |
| Web Components   | [`examples/framework-web-components/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-web-components) (committed translations, no API key) |
| Plain TypeScript | [`examples/framework-typescript/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-typescript) (committed translations, no API key)         |
| Astro            | [`examples/framework-astro/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-astro) (offline fake provider)                                |

The bundler examples are [`examples/bundler-vite/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-vite), [`examples/bundler-esbuild/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-esbuild), [`examples/bundler-rollup/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-rollup), [`examples/bundler-webpack/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-webpack) [`examples/bundler-rspack/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-rspack) and [`examples/bundler-bun/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-bun).

The Svelte, Solid, Preact, TanStack Start, React Router 8, Lit, Web Components and plain TypeScript examples have `build:de` and `build:runtime` scripts. The Astro example has only build scripts, and the React example has neither.
