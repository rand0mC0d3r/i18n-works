# @i18n-works/unplugin

The [unplugin](https://github.com/unjs/unplugin) hook adapter behind [i18n-works](https://github.com/rand0mC0d3r/i18n-works), shared by the Vite, esbuild, Rollup, webpack, rspack and Bun plugins.

Most projects do not need this package. Install [`i18n-works`](https://www.npmjs.com/package/i18n-works) and import your bundler subpath (`i18n-works/vite`, `i18n-works/esbuild`, `i18n-works/rollup`, `i18n-works/webpack`, `i18n-works/rspack`, or `i18n-works/bun`), or install [`@i18n-works/parcel`](https://www.npmjs.com/package/@i18n-works/parcel) for Parcel 2 or [`@i18n-works/next`](https://www.npmjs.com/package/@i18n-works/next) for Next.js (Turbopack and webpack). Install `@i18n-works/unplugin` directly only to build an integration for another `unplugin` target.

```sh
npm install @i18n-works/unplugin
```

Keep the version aligned with the other `@i18n-works/*` packages in the same project.

## Usage

`createI18nWorksUnplugin` takes a loader that returns the plugin options. The loader receives the project root and the command, and returns the value of `i18n-works.config.js`, or a promise of it. Use `loadOptionsFile` from `@i18n-works/build` to read that file with your bundler's own loader.

```ts
import { pathToFileURL } from "node:url";

import { loadOptionsFile } from "@i18n-works/build";
import { createI18nWorksUnplugin } from "@i18n-works/unplugin";

const plugin = createI18nWorksUnplugin((root) =>
  loadOptionsFile(root, async (file) => (await import(pathToFileURL(file).href)).default),
);

// plugin.vite(), plugin.esbuild(), plugin.rollup() and the other unplugin targets
```

Vite-only behaviour, such as the dev server and HMR, is added on top of the shared hooks. The shared hooks run for every target.

## Exports

| Export                    | What it does                                                                       |
| ------------------------- | ---------------------------------------------------------------------------------- |
| `createI18nWorksUnplugin` | Builds the unplugin instance from a loader and optional explicit source adapters.  |
| `CreateUnpluginOptions`   | Optional behavior flags for `createI18nWorksUnplugin` (for example `onlyIndexed`). |

## Dependencies

It delegates build orchestration, `Syncer`, config loaders and optional framework adapter resolution to `@i18n-works/build`, and binds them to `unplugin`.
