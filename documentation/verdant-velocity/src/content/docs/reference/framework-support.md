---
title: Framework support
description: Which frameworks, Vite versions and delivery modes i18n-works supports, and the minimal and latest versions it was tested with.
---

Each row below is a real project that installs a packed copy of this package, runs `vite build` or `astro build`, and checks the output for translated text. Only the combinations listed here were tested. Anything else is untested, even when the peer ranges allow it.

## Tested combinations

| Framework | Minimal tested                                                            | Latest tested                                                       | Build delivery              | Runtime delivery                 |
| --------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------- | -------------------------------- |
| React     | `react` 19.0.0, `@vitejs/plugin-react` 6.0.0, `vite` 8.0.0                | `react` 19.3.1, `@vitejs/plugin-react` 6.3.1, `vite` 8.4.1          | Passes (minimal and latest) | Builds (minimal only, see below) |
| Svelte    | `svelte` 5.46.4, `@sveltejs/vite-plugin-svelte` 7.0.0, `vite` 8.0.0       | `svelte` 5.60.2, `@sveltejs/vite-plugin-svelte` 7.3.3, `vite` 8.4.1 | Passes (minimal and latest) | Builds (minimal and latest)      |
| Solid     | `solid-js` 1.9.16, `vite-plugin-solid` 2.11.17, `vite` 8.0.0              | `solid-js` 1.9.20, `vite-plugin-solid` 2.11.17, `vite` 8.4.1        | Passes (minimal and latest) | Builds (minimal and latest)      |
| Astro     | `astro` 7.0.0, `@astrojs/compiler` 4.0.0 (`vite` 8.4.1 resolved by Astro) | `astro` 7.4.14, `@astrojs/compiler` 4.0.0, `vite` 8.4.1             | Passes (minimal and latest) | Not verified                     |

Runtime delivery cells mean the runtime build completes and emits the expected pages. The runtime switcher has not been opened in a browser for any framework, so check it in your own app before relying on it.

Node.js 26 is the only Node version tested, on 26.7.0.

## Versions and ranges

- **Vite:** 8.0.0 is the lowest tested version, and the plugin declares `vite` `>=8.0.0`. Vite 7 and earlier are not supported.
- **rolldown:** the plugin declares `rolldown` `>=1.4.0`. Vite 8.0.0 depends on an older rolldown release, so the minimal rows install `rolldown` 1.4.0 directly.
- **React:** only React 19 was tested. React 18 and earlier are not tested.
- **Svelte:** the plugin declares `svelte` `>=5.46.4`, the tested floor, which is the version `@sveltejs/vite-plugin-svelte` 7.0.0 requires. Svelte 5.0 to 5.46.3 and Svelte 4 are not tested.
- **Solid:** `vite-plugin-solid` 2.11.17 declares `solid-js` `^1.7.2`, but its `babel-preset-solid` dependency needs `solid-js` 1.9.16 or later. Pinning `solid-js` 1.7.2 with it fails to install. Solid 1.8 and Solid 2.x are not tested.
- **Astro:** Astro 7.0.0 and 7.4.14 were tested. Astro 7 does not depend on `@astrojs/compiler`, so install it yourself (`npm install -D @astrojs/compiler`). Astro 6 and earlier are not tested.

## Combinations that are not tested

- Two frameworks in one project, such as React and Svelte together.
- Runtime delivery in Astro. Astro components render on the server, so runtime switching needs a client island, which has not been built.
- Frameworks not listed above, including Vue, Preact and Next.js.

## Examples

The repository contains one example per framework. Each one installs the local package with `file:../..`, so run `bun run build` in the repository root first.

| Framework | Example                                                                                                           |
| --------- | ----------------------------------------------------------------------------------------------------------------- |
| React     | [`example/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/example) (uses hosted providers)                 |
| Svelte    | [`examples/svelte/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/svelte) (offline fake provider) |
| Solid     | [`examples/solid/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/solid) (offline fake provider)   |
| Astro     | [`examples/astro/`](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/astro) (offline fake provider)   |

The Svelte and Solid examples have a `build:runtime` script. The Astro example has only build scripts.
