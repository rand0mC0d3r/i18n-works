---
title: Packages
description: The npm packages behind i18n-works, what each one holds, how they depend on each other, their peer dependencies, and which ones to install.
icon: npm
---

![Modular architecture of the 14 i18n-works npm packages across umbrella bundler subpaths, shared engine, framework integrations and CMS integrations](../../../assets/i18n-works/packages-architecture.jpg)

i18n-works is published as fifteen npm packages. The `i18n-works` umbrella package is bundler-neutral: install `i18n-works` and import your bundler plugin from `i18n-works/vite`, `i18n-works/esbuild`, `i18n-works/rollup`, `i18n-works/webpack`, `i18n-works/rspack`, or `i18n-works/bun` (all bundler peers are optional). Framework adapters, Parcel 2, Next.js and CMS integrations are installed only when you use them. For exact package `dist/` sizes, transitive `node_modules` weight, and browser bundle costs across bundler and framework permutations, see [Dist & bundle footprint](../dist-footprint/).

## The packages

| Package                     | Install it when                                                         | What it holds                                                                                                                                                                                                                          |
| --------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `i18n-works`                | You want one bundler-neutral package with plugins, CLI and types.       | Config/provider helpers and `defineConfig` on `.`, compiler tools on `./compiler`, bundler plugins on `./vite`, `./esbuild`, `./rollup`, `./webpack`, `./rspack`, `./bun`, `./runtime`, `./client`, `./cli`, and the `i18n-works` CLI. |
| `@i18n-works/build`         | You build a bundler, framework or CLI integration on the sync pipeline. | Bundler-agnostic build orchestration: `Syncer`, `BundlerRunner`, config loaders, optional adapter discovery, single-file transforms and `virtual:i18n-works` codegen.                                                                  |
| `@i18n-works/unplugin`      | You write an integration for another `unplugin` target.                 | Thin [unplugin](https://github.com/unjs/unplugin) hook adapter (`createI18nWorksUnplugin`) backed by `@i18n-works/build`.                                                                                                              |
| `@i18n-works/core`          | You write a tool on the shared catalogue engine.                        | The framework-neutral engine: catalogues, registries, locale files, options (`defineConfig`, `validateOptions`) and shared types.                                                                                                      |
| `@i18n-works/runtime`       | You need browser locale loading or formatting without the build engine. | The browser runtime: locale loaders, ICU formatting, `tpick`, message lookup and `./client` virtual module types.                                                                                                                      |
| `@i18n-works/compiler`      | You build a source extractor or transform.                              | Source parsing (via `oxc-parser`), extraction, source adapters and source rewrites.                                                                                                                                                    |
| `@i18n-works/providers`     | You configure or implement AI translation providers.                    | Anthropic, Gemini, OpenAI-compatible and fallback provider implementations and response schemas.                                                                                                                                       |
| `@i18n-works/cli`           | You use or embed the `i18n-works` command-line tools.                   | Browse, translate, prune and report commands.                                                                                                                                                                                          |
| `@i18n-works/parcel`        | Your project builds with Parcel 2.                                      | The Parcel 2 resolver, transformer, `i18nWorks()` config helper and `./client` types.                                                                                                                                                  |
| `@i18n-works/next`          | Your project uses Next.js (Turbopack or webpack).                       | The `withI18nWorks()` webpack adapter, `withTurbopack()`, Turbopack loaders (`./turbopack`) and `./client` types.                                                                                                                      |
| `@i18n-works/svelte`        | Your project extracts `t()` calls from `.svelte` files.                 | The Svelte source adapter.                                                                                                                                                                                                             |
| `@i18n-works/vue`           | Your project extracts `t()` calls from `.vue` files.                    | The Vue source adapter.                                                                                                                                                                                                                |
| `@i18n-works/astro`         | Your project extracts `t()` calls from `.astro` files.                  | The Astro source adapter.                                                                                                                                                                                                              |
| `@i18n-works/analog`        | Your project uses AnalogJS / Angular with Vite.                         | The AnalogJS Vite plugin, Angular template adapter and `./client` types.                                                                                                                                                               |
| `@i18n-works/cms-wordpress` | Your JavaScript app reads content from WordPress.                       | A framework-neutral WordPress REST API client. No PHP runtime or PHP development tools are required.                                                                                                                                   |

## Umbrella subpath exports (`i18n-works`)

`i18n-works` exposes eleven focused subpaths so build plugins, compiler utilities, CLI tools, browser helpers and TypeScript declarations stay cleanly separated:

| Subpath               | Where to use it                  | What it exports                                                                                                                                                                   |
| --------------------- | -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `i18n-works`          | `i18n-works.config.js`, Node     | `defineConfig`, provider presets (`hosted`, `local`, `HostedService`, `LocalService`), provider classes, `locales` groups, `PartialTranslationError` and core types.              |
| `i18n-works/compiler` | Build & extraction scripts       | Source parsing and transform helpers: `extractMessages`, `parseSource`, `transformSource`, `findAdapter` and AST/adapter types.                                                   |
| `i18n-works/vite`     | `vite.config.ts`, `astro.config` | Default Vite plugin (`i18nWorks()`). Requires optional peer `vite`.                                                                                                               |
| `i18n-works/esbuild`  | esbuild scripts                  | Default esbuild plugin (`i18nWorks()`). Requires optional peer `esbuild`.                                                                                                         |
| `i18n-works/rollup`   | `rollup.config.mjs`              | Default Rollup plugin (`i18nWorks()`). Requires optional peer `rollup`.                                                                                                           |
| `i18n-works/webpack`  | `webpack.config.mjs`             | Default webpack plugin (`i18nWorks()`). Requires optional peer `webpack`.                                                                                                         |
| `i18n-works/rspack`   | `rspack.config.mjs`              | Default rspack plugin (`i18nWorks()`). Requires optional peer `@rspack/core`.                                                                                                     |
| `i18n-works/bun`      | `Bun.build()` scripts            | Default Bun plugin (`i18nWorks()`). Runs natively under Bun.                                                                                                                      |
| `i18n-works/runtime`  | Browser & SSR app code           | Browser-safe helpers only: `tpick`, `formatMessage`, `formatAutoPluralMessage`, `createLocaleLoader`, `resolveLocale`, `unwrapDefault`.                                           |
| `i18n-works/client`   | `.d.ts` or `tsconfig.json`       | Ambient `declare module "virtual:i18n-works"` TypeScript declarations (`/// <reference types="i18n-works/client" />`; also on `@i18n-works/{runtime,next,parcel,analog}/client`). |
| `i18n-works/cli`      | Node scripts & CI tooling        | Programmatic CLI API: `browse`, `listLanguages`, `prune`, `stats`, `translate`.                                                                                                   |

## How they depend on each other

```text
i18n-works (exports ./compiler, ./vite, ./esbuild, ./rollup, ./webpack, ./rspack, ./bun, ./runtime, ./client, ./cli)
├── @i18n-works/unplugin ──> @i18n-works/build, @i18n-works/compiler, @i18n-works/core
├── @i18n-works/build    ──> @i18n-works/core, @i18n-works/compiler, @i18n-works/providers, @i18n-works/runtime
├── @i18n-works/core     ──> no internal dependencies
├── @i18n-works/runtime  ──> no internal dependencies
├── @i18n-works/compiler ──> @i18n-works/core (uses oxc-parser directly)
├── @i18n-works/providers──> @i18n-works/core
└── @i18n-works/cli      ──> @i18n-works/build, @i18n-works/compiler, @i18n-works/core

Optional integrations (install only when needed):
@i18n-works/svelte        ──> @i18n-works/compiler
@i18n-works/vue           ──> @i18n-works/compiler
@i18n-works/astro         ──> @i18n-works/compiler
@i18n-works/analog        ──> @i18n-works/build, @i18n-works/compiler, @i18n-works/core
@i18n-works/parcel        ──> @i18n-works/build, @i18n-works/compiler, @i18n-works/core
@i18n-works/next          ──> @i18n-works/build, @i18n-works/compiler, @i18n-works/core, @i18n-works/runtime, @i18n-works/unplugin
@i18n-works/cms-wordpress ──> no i18n-works runtime dependency
```

`i18n-works` installs only the engine, compiler, providers, runtime, shared build orchestration (`@i18n-works/build`), unplugin adapter (`@i18n-works/unplugin`) and CLI. It does not pull in Vite, webpack, Vue, Svelte, Astro, AnalogJS or Next.js packages. When you install `@i18n-works/svelte`, `@i18n-works/vue` or `@i18n-works/astro`, `@i18n-works/build` loads the matching adapter automatically when it parses files of that kind. [`i18n-works.config.js`](../../configuration/plugin-options/) has no option for adding custom adapters.

All fifteen packages share one release version number, and internal `dependencies` and `peerDependencies` declare compatible caret (`^`) ranges against that version so patch bumps resolve cleanly without duplicate engine copies. See [Versioning and releases](../versioning/).

## Peer dependencies

Peer dependencies are not installed as part of i18n-works. Your package manager normally installs required peers for you. Install an optional peer yourself when your project uses that bundler or framework.

| Package              | Peer dependency                         | Required | Needed for                             |
| -------------------- | --------------------------------------- | -------- | -------------------------------------- |
| `i18n-works`         | `vite` `>=4.4.0`                        | No       | Using `i18n-works/vite`.               |
| `i18n-works`         | `esbuild` `>=0.17.0`                    | No       | Using `i18n-works/esbuild`.            |
| `i18n-works`         | `rollup` `>=4.0.0`                      | No       | Using `i18n-works/rollup`.             |
| `i18n-works`         | `webpack` `>=5.61.0`                    | No       | Using `i18n-works/webpack`.            |
| `i18n-works`         | `@rspack/core` `>=2.0.0`                | No       | Using `i18n-works/rspack`.             |
| `@i18n-works/build`  | `@i18n-works/astro` `^1.2.0`            | No       | `.astro` files that import `t()`.      |
| `@i18n-works/build`  | `@i18n-works/svelte` `^1.2.0`           | No       | `.svelte` files that import `t()`.     |
| `@i18n-works/build`  | `@i18n-works/vue` `^1.2.0`              | No       | `.vue` files that import `t()`.        |
| `@i18n-works/parcel` | `@parcel/core` `>=2.9.0`                | Yes      | Running the Parcel 2 build.            |
| `@i18n-works/next`   | `next` `>=15.0.0`                       | No       | Next.js webpack and Turbopack builds.  |
| `@i18n-works/svelte` | `svelte` `>=5.0.0`                      | No       | `.svelte` files that import `t()`.     |
| `@i18n-works/vue`    | `vue` `>=3.0.0`                         | No       | `.vue` files that import `t()`.        |
| `@i18n-works/astro`  | `@astrojs/compiler` `>=2.4.0`           | No       | `.astro` files that import `t()`.      |
| `@i18n-works/analog` | `vite` `>=4.4.0`                        | Yes      | Running the AnalogJS Vite build.       |
| `@i18n-works/analog` | `@analogjs/vite-plugin-angular` `>=1.0` | No       | AnalogJS / Angular Vite compilation.   |
| `@i18n-works/analog` | `@angular/compiler` `>=19.0.0`          | No       | Inline and external Angular templates. |

An optional peer is loaded only when a file of its kind is parsed. If it is missing, the build fails with a message that names the package to install.

## Install

### A Vite project

Install `i18n-works`, import the plugin from `i18n-works/vite`, and follow the [installation guide](../../getting-started/installation/) for your framework:

```sh
npm install -D i18n-works
```

If the project has `.svelte`, `.vue` or `.astro` files that import `t()`, install the matching framework adapter and compiler covered in the framework guide: [Svelte](../../getting-started/installation/svelte/), [Vue](../../getting-started/installation/vue/) or [Astro](../../getting-started/installation/astro/).

### An esbuild project

Install `i18n-works` alongside `esbuild` and import from `i18n-works/esbuild`:

```sh
npm install -D i18n-works esbuild
```

Add the plugin to your esbuild build. The [esbuild guide](../../getting-started/installation/esbuild/) has the full setup.

### A Rollup project

Install `i18n-works`, `rollup`, and `@rollup/plugin-node-resolve` and import from `i18n-works/rollup`:

```sh
npm install -D i18n-works rollup @rollup/plugin-node-resolve
```

Add the plugin to your Rollup build. The [Rollup guide](../../getting-started/installation/rollup/) has the full setup.

### A webpack project

Install `i18n-works` alongside `webpack` and import from `i18n-works/webpack`:

```sh
npm install -D i18n-works webpack
```

Add the plugin to your webpack config. The [webpack guide](../../getting-started/installation/webpack/) has the full setup.

### An rspack project

Install `i18n-works` alongside `@rspack/core` and import from `i18n-works/rspack`:

```sh
npm install -D i18n-works @rspack/core
```

Add the plugin to your rspack config. The [rspack guide](../../getting-started/installation/rspack/) has the full setup.

### A Bun project

Install `i18n-works` and import from `i18n-works/bun`. Bun has its own bundler, so no separate bundler package is needed:

```sh
bun add -d i18n-works
```

Add the plugin to your `Bun.build` call. The [Bun guide](../../getting-started/installation/bun/) has the full setup.

### A Parcel 2 project

Install `@i18n-works/parcel` and `parcel` (add `i18n-works` too if you want provider helpers and the `i18n-works` CLI):

```sh
npm install -D @i18n-works/parcel parcel i18n-works
```

Register the resolver and transformer in `.parcelrc`. The [Parcel 2 guide](../../getting-started/installation/parcel/) has the full setup.

### A Next.js project (Turbopack or webpack)

Install `@i18n-works/next` (add `i18n-works` too for provider helpers, `i18n-works/client` types, and the `i18n-works` CLI) in your Next.js 15+ or 16 project:

```sh
npm install -D @i18n-works/next i18n-works
```

Pass `i18nWorks()` from `@i18n-works/next/turbopack` to `turbopack` in `next.config.mjs` (see the [Turbopack guide](../../getting-started/installation/turbopack/)), or wrap your config with `withI18nWorks()` from `@i18n-works/next` for webpack (see the [Next.js guide](../../getting-started/installation/next/)).

### A WordPress REST frontend

Install the framework-neutral CMS package alongside the frontend framework and bundler:

```sh
npm install @i18n-works/cms-wordpress i18n-works
```

Or use the repository installer:

```sh
node install-i18n-works.mjs --cms wordpress
```

The package reads WordPress REST data and does not install or run PHP. See [WordPress REST API](../../getting-started/installation/cms-wordpress/).

### Your own tool on the engine

Install `@i18n-works/core` for catalogues and shared types. Add `@i18n-works/compiler` for source extraction:

```sh
npm install @i18n-works/core @i18n-works/compiler
```

The shared core exports catalogue building and registry functions such as `buildCatalogs`; `@i18n-works/compiler` exports `extractMessages` and `transformSource`. To extract from `.svelte` files, add the adapter and pass it to `extractMessages` as the fourth argument:

```sh
npm install @i18n-works/svelte svelte
```

```js
import { extractMessages } from "@i18n-works/compiler";
import { svelteAdapter } from "@i18n-works/svelte";

const messages = extractMessages(source, "Button.svelte", undefined, [svelteAdapter]);
```

If the project also installs `i18n-works`, keep compatible major/minor versions across `@i18n-works/*`.
