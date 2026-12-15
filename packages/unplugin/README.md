# @i18n-works/unplugin

The bundler-neutral build logic behind [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It provides the [unplugin](https://github.com/unjs/unplugin) hooks and the shared per-root bundler runner used by Vite, esbuild, Rollup, webpack, rspack, Bun, Parcel 2 and Turbopack.

Most projects do not need this package. Install [`i18n-works`](https://www.npmjs.com/package/i18n-works) for Vite, [`@i18n-works/bundler-esbuild`](https://www.npmjs.com/package/@i18n-works/bundler-esbuild) for esbuild, [`@i18n-works/bundler-rollup`](https://www.npmjs.com/package/@i18n-works/bundler-rollup) for Rollup, [`@i18n-works/bundler-webpack`](https://www.npmjs.com/package/@i18n-works/bundler-webpack) for webpack, [`@i18n-works/bundler-rspack`](https://www.npmjs.com/package/@i18n-works/bundler-rspack) for rspack, [`@i18n-works/bundler-bun`](https://www.npmjs.com/package/@i18n-works/bundler-bun) for Bun, [`@i18n-works/bundler-parcel`](https://www.npmjs.com/package/@i18n-works/bundler-parcel) for Parcel 2, or [`@i18n-works/bundler-turbopack`](https://www.npmjs.com/package/@i18n-works/bundler-turbopack) for Turbopack. Install `@i18n-works/unplugin` directly only to build an integration for another bundler.

```sh
npm install @i18n-works/unplugin
```

Keep the version the same as the other `@i18n-works/*` packages in the same project. They are released together.

## Usage

`createI18nWorksUnplugin` takes a loader that returns the plugin options. The loader receives the project root and the command, and returns the value of `i18n-works.config.js`, or a promise of it. Use `loadOptionsFile` to read that file with your bundler's own loader.

```ts
import { pathToFileURL } from "node:url";

import { createI18nWorksUnplugin, loadOptionsFile } from "@i18n-works/unplugin";

const plugin = createI18nWorksUnplugin((root) =>
  loadOptionsFile(root, async (file) => (await import(pathToFileURL(file).href)).default),
);

// plugin.vite(), plugin.esbuild(), plugin.rollup() and the other unplugin targets
```

Vite-only behaviour, such as the dev server and HMR, is added on top of the shared hooks. The shared hooks run for every target.

## Exports

| Export                         | What it does                                                                                                         |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `createI18nWorksUnplugin`      | Builds the unplugin instance from a loader and optional explicit source adapters.                                    |
| `createBundlerRunner`          | Manages cached per-root sync sessions, config reload and transforms for non-unplugin bundlers (Parcel 2, Turbopack). |
| `transformFile`                | Runs source extraction and rewriting for a single file against an active session.                                    |
| `CONSOLE_REPORT`               | Default console `Reporter` used by non-unplugin bundler runners.                                                     |
| `OPTIONAL_ADAPTERS`            | Metadata for the optional Svelte, Vue and Astro source adapter packages.                                             |
| `loadOptionalAdapter`          | Lazily loads an installed optional framework adapter package from the project.                                       |
| `resolveAdaptersForFile`       | Returns explicit or cached optional adapters needed for a given source file.                                         |
| `loadOptionsFile`              | Reads `i18n-works.config.js` through a bundler-specific import function.                                             |
| `createRuntimeModule`          | Returns the code of the `virtual:i18n-works` module.                                                                 |
| `reporterFor`, `reportLocales` | Prints sync results through a `Reporter` with `error`, `info` and `warn` methods.                                    |

## Dependencies

It depends on `@i18n-works/core`, `@i18n-works/compiler`, `@i18n-works/providers`, `@i18n-works/runtime`, and `unplugin`. The Svelte, Vue and Astro adapters (`@i18n-works/framework-svelte`, `@i18n-works/framework-vue`, `@i18n-works/framework-astro`) are optional peer dependencies loaded on demand only when matching component files import `virtual:i18n-works`. Install the bundler and any framework adapter you use alongside it.
