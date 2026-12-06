---
title: Framework support
description: Which frameworks, Vite versions and delivery modes i18n-works supports, and the minimal and latest versions it was tested with.
---

Each row below is a real project that installs a packed copy of this package, runs `vite build` or `astro build`, and checks the output for translated text. Only the combinations listed here were tested. Anything else is untested, even when the peer ranges allow it.

## Where it runs

| Requirement      | Supported                                                                                                                                                                                          |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bundler          | Vite 4.4.0 or later (tested 4.4 to 8.x). Only Vite is supported. Webpack, Rspack, Rollup, esbuild and Next.js are not.                                                                             |
| Node.js          | 22.18 or later, tested on 22.18.0 and 26.7.0.                                                                                                                                                      |
| Source files     | `.tsx`, `.jsx`, `.ts` and `.js` for every platform, plus `.svelte` and `.astro` for those frameworks. The default `include` is `src/**/*.{tsx,jsx,ts,js,svelte,astro}`. `.vue` files are not read. |
| Platforms        | React, Preact, Svelte, Solid, Astro, TanStack Start, React Router 7, Lit, Web Components and plain TypeScript. Vue is not supported.                                                               |
| Server rendering | TanStack Start and React Router 7 server bundles and Astro output are checked at build time for translated text. Runtime switching on the server is not tested.                                    |

## Tested combinations

| Framework        | Minimal tested                                                            | Latest tested                                                                                                                 | Build delivery              | Runtime delivery                 |
| ---------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------- |
| React            | `react` 19.0.0, `@vitejs/plugin-react` 6.0.0, `vite` 8.0.0                | `react` 19.3.1, `@vitejs/plugin-react` 6.3.1, `vite` 8.4.1                                                                    | Passes (minimal and latest) | Builds (minimal only, see below) |
| Svelte           | `svelte` 5.46.4, `@sveltejs/vite-plugin-svelte` 7.0.0, `vite` 8.0.0       | `svelte` 5.60.2, `@sveltejs/vite-plugin-svelte` 7.3.3, `vite` 8.4.1                                                           | Passes (minimal and latest) | Builds (minimal and latest)      |
| Solid            | `solid-js` 1.9.16, `vite-plugin-solid` 2.11.17, `vite` 8.0.0              | `solid-js` 1.9.20, `vite-plugin-solid` 2.11.17, `vite` 8.4.1                                                                  | Passes (minimal and latest) | Builds (minimal and latest)      |
| Preact           | `preact` 10.5.2, `@preact/preset-vite` 2.5.0, `vite` 4.4.0                | `preact` 11.3.0, `@preact/preset-vite` 2.10.6, `vite` 8.4.1                                                                   | Passes (minimal and latest) | Builds (minimal and latest)      |
| TanStack Start   | Not tested                                                                | `@tanstack/react-start` 1.170.1, `@tanstack/react-router` 1.171.0, `react` 19.3.1, `@vitejs/plugin-react` 6.3.1, `vite` 8.4.1 | Passes (latest)             | Builds (latest)                  |
| React Router 7   | Not tested                                                                | `react-router` 7.18.7, `@react-router/dev` 7.18.7, `react` 19.3.1, `vite` 8.4.1                                               | Passes (latest)             | Builds (latest)                  |
| Lit              | Not tested                                                                | `lit` 3.3.3, `vite` 8.4.1, `typescript` 7.0.2                                                                                 | Passes (latest)             | Builds (latest)                  |
| Web Components   | Not tested                                                                | `vite` 8.4.1, `typescript` 7.0.2                                                                                              | Passes (latest)             | Builds (latest)                  |
| Plain TypeScript | Not tested                                                                | `vite` 8.4.1, `typescript` 7.0.2                                                                                              | Passes (latest)             | Builds (latest)                  |
| Astro            | `astro` 7.0.0, `@astrojs/compiler` 4.0.0 (`vite` 8.4.1 resolved by Astro) | `astro` 7.4.14, `@astrojs/compiler` 4.0.0, `vite` 8.4.1                                                                       | Passes (minimal and latest) | Not verified                     |

Runtime delivery cells mean the runtime build completes and moves each locale into its own catalogue, so the main bundle does not contain the translated text. The runtime switcher was opened in a browser only for Preact, at its minimal and latest versions. For the other frameworks, check it in your own app before relying on it.

Node.js 22.18.0 and 26.7.0 are the tested versions. Node 22.12 to 22.17 cannot load the TypeScript build config (`tsdown.config.ts`), so the package cannot be built from source there. Node 22.12 runs the tests and the example builds, but it is not a supported floor.

## Versions and ranges

- **Vite:** the plugin declares `vite` `>=4.4.0`. Vite 4.4.0 is the lowest version where both `vite build` and `vite` (dev server) work. Vite 4.0 to 4.3 build, but the dev server fails on start with `this.info is not a function`, and Vite 3 fails to build. Vite 4.4.0, 5, 6, 7 and 8 were tested for build and dev.
- **rolldown:** the plugin declares `rolldown` `>=1.0.0-rc.4`, the first release that exports `parseSync` from `rolldown/utils`. Earlier releases fail with `parseSync` not found. Release rc.4 and rc.5 do not export the `ESTree` type, so the plugin's own `tsc` check needs `rolldown` rc.6 or later. Vite 8.0.0 depends on an older rolldown release, so install `rolldown` yourself if your package manager does not pick it up. npm 7 and later install it automatically; with `--legacy-peer-deps` you must add it.
- **React:** only React 19 was tested. React 18 and earlier are not tested.
- **Svelte:** the plugin declares `svelte` `>=5.0.0`. The plugin parses the modern Svelte 5 AST, which Svelte 5.0.0 provides. Svelte 4 returns the legacy AST, so its `.svelte` files are not read. Svelte 5.0.0 and 5.46.4 were tested.
- **Solid:** `vite-plugin-solid` 2.11.17 declares `solid-js` `^1.7.2`, but its `babel-preset-solid` dependency needs `solid-js` 1.9.16 or later. Pinning `solid-js` 1.7.2 with it fails to install. Solid 1.8 and Solid 2.x are not tested.
- **Preact:** `preact` 10.5.0 and 10.5.1 fail to build. Their `./jsx-runtime` export points to `jsx-runtime.mjs`, but the package ships `jsxRuntime.mjs`, so `preact/jsx-runtime` does not resolve. 10.5.2 is the lowest release that works. The runtime switcher uses `useState` and `useEffect` instead of `useSyncExternalStore`, which needs Preact 10.11 or later. `@preact/preset-vite` 2.5.0 is the lowest preset whose peer range includes Vite 4. npm installs `@babel/core` as its peer dependency. Preact 11.3.0 with `@preact/preset-vite` 2.10.6 and Vite 8.4.1 is the latest tested.
- **TanStack Start:** only the latest row was tested. The example lists `i18nWorks()` first in `plugins`, ahead of `nitro()`, `tanstackStart()` and `viteReact()`. Keep that order.
- **React Router 7:** the default `include` (`src/**`) does not match the `app/` folder, so set `include: ["app/**/*.{ts,tsx,js,jsx}"]`. Without it the registry is empty.
- **Lit:** `lit` 3.3.3 was tested with TypeScript 7. TypeScript 7 rejects Lit's legacy `@property` field decorators unless `experimentalDecorators` is `true` and `useDefineForClassFields` is `false` in `tsconfig.json`, as the Lit example sets. No framework Vite plugin is needed. Only `i18nWorks()` goes in `plugins`.
- **Web Components and plain TypeScript:** no framework Vite plugin is needed. Only `i18nWorks()` goes in `plugins`.
- **Astro:** Astro 7.0.0 and 7.4.14 were tested. Astro 7 does not depend on `@astrojs/compiler`, so install it yourself (`npm install -D @astrojs/compiler`). Astro 6 and earlier are not tested. The plugin declares `@astrojs/compiler` `>=2.4.0`. Versions 2.0.0 to 2.3.x load but fail to report template errors with the file name, and 1.x does not export `@astrojs/compiler/sync`. Versions 2.4.0, 2.13.0 and 3.0.0 were tested.

## Combinations that are not tested

- Two frameworks in one project, such as React and Svelte together.
- Runtime delivery in Astro. Astro components render on the server, so runtime switching needs a client island, which has not been built.
- Minimal versions of TanStack Start, React Router 7, Lit, Web Components and plain TypeScript. Only the latest versions in the table were tested.
- Vue. The plugin does not read `.vue` files, so `t()` calls in Vue components are not extracted.
- Frameworks and bundlers not listed above, such as Qwik, Next.js, Webpack and Rspack.

## Examples

The repository contains one example per framework or platform. Each one installs the local package with `file:../..`, so run `bun run build` in the repository root first.

| Framework        | Example                                                                                                                                        |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| React            | [`examples/react/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/react) (uses hosted providers)                                |
| Svelte           | [`examples/svelte/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/svelte) (offline fake provider)                              |
| Solid            | [`examples/solid/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/solid) (offline fake provider)                                |
| Preact           | [`examples/preact/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/preact) (offline fake provider)                              |
| TanStack Start   | [`examples/tanstack-start/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/tanstack-start) (committed translations, no API key) |
| React Router 7   | [`examples/react-router/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/react-router) (committed translations, no API key)     |
| Lit              | [`examples/lit/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/lit) (committed translations, no API key)                       |
| Web Components   | [`examples/web-components/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/web-components) (committed translations, no API key) |
| Plain TypeScript | [`examples/typescript/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/typescript) (committed translations, no API key)         |
| Astro            | [`examples/astro/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/astro) (offline fake provider)                                |

The Svelte, Solid, Preact, TanStack Start, React Router 7, Lit, Web Components and plain TypeScript examples have `build:de` and `build:runtime` scripts. The Astro example has only build scripts, and the React example has neither.
