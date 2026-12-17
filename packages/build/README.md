# @i18n-works/build

The bundler-agnostic build orchestration layer behind [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It provides `Syncer`, `BundlerRunner`, lazy config loaders, optional framework adapter resolution, dev-server HMR helpers, single-file transforms, and `virtual:i18n-works` code generation shared by the unplugin targets, CLI, AnalogJS, Next.js and Parcel 2 integrations.

Most projects do not need to install this package directly. Install [`i18n-works`](https://www.npmjs.com/package/i18n-works) and import your bundler subpath (`i18n-works/vite`, `i18n-works/esbuild`, `i18n-works/rollup`, `i18n-works/webpack`, `i18n-works/rspack`, or `i18n-works/bun`). Install `@i18n-works/build` directly only when building a custom bundler or CLI integration.

```sh
npm install @i18n-works/build
```

Keep the version aligned with the other `@i18n-works/*` packages in the same project.

## Exports

| Export                         | What it does                                                                                                         |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `Syncer`                       | Owns the source index, extraction cache, catalogue writes and translation runs for one project root.                 |
| `createBundlerRunner`          | Manages cached per-root sync sessions, config reload and transforms for non-unplugin bundlers (Parcel 2, Turbopack). |
| `transformFile`                | Runs source extraction and rewriting for a single file against an active session.                                    |
| `CONSOLE_REPORT`               | Default console `Reporter` used by non-unplugin bundler runners.                                                     |
| `OPTIONAL_ADAPTERS`            | Metadata for the optional Svelte, Vue and Astro source adapter packages.                                             |
| `loadOptionalAdapter`          | Lazily loads an installed optional framework adapter package from the project.                                       |
| `resolveAdaptersForFile`       | Returns explicit or cached optional adapters needed for a given source file.                                         |
| `loadOptionsFile`              | Reads `i18n-works.config.js` through a bundler-specific import function.                                             |
| `loadProjectConfig`            | Loads `i18n-works.config.js` using Vite when available, otherwise Node's native loader.                              |
| `createRuntimeModule`          | Returns the code of the `virtual:i18n-works` module.                                                                 |
| `reporterFor`, `reportLocales` | Prints sync results through a `Reporter` with `error`, `info` and `warn` methods.                                    |

## Dependencies

It depends on `@i18n-works/core`, `@i18n-works/compiler`, `@i18n-works/providers`, and `@i18n-works/runtime`. The Svelte, Vue and Astro adapters (`@i18n-works/svelte`, `@i18n-works/vue`, `@i18n-works/astro`) are optional peer dependencies loaded on demand only when matching component files import `virtual:i18n-works`.
