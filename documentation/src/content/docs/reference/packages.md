---
title: Packages
description: The npm packages behind i18n-works, what each one holds, how they depend on each other, their peer dependencies, and which ones to install.
icon: npm
---

![Modular architecture of the 21 i18n-works npm packages across bundler plugins, shared engine, framework adapters and CMS integrations](../../../assets/i18n-works/packages-architecture.jpg)

i18n-works is published as twenty-one npm packages. The `i18n-works` umbrella package is bundler-neutral: install `i18n-works` and import your bundler plugin from `i18n-works/vite`, `i18n-works/esbuild`, `i18n-works/rollup`, `i18n-works/webpack`, `i18n-works/rspack`, or `i18n-works/bun` (all bundler peers are optional). Standalone `@i18n-works/bundler-*` packages also work without installing `i18n-works`, and framework adapters, Parcel 2, Turbopack and CMS integrations are installed only when you use them.

## The packages

| Package                         | Install it when                                                         | What it holds                                                                                                                                                                       |
| ------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `i18n-works`                    | You want one bundler-neutral package with plugins, CLI and types.       | Config/provider helpers on `.`, bundler plugins on `./vite`, `./esbuild`, `./rollup`, `./webpack`, `./rspack`, `./bun`, `./runtime`, `./client`, `./cli`, and the `i18n-works` CLI. |
| `@i18n-works/bundler-vite`      | You want only the standalone Vite plugin.                               | The `i18nWorks()` Vite plugin.                                                                                                                                                      |
| `@i18n-works/bundler-esbuild`   | You want only the standalone esbuild plugin.                            | The `i18nWorks()` esbuild plugin.                                                                                                                                                   |
| `@i18n-works/bundler-rollup`    | You want only the standalone Rollup plugin.                             | The `i18nWorks()` Rollup plugin.                                                                                                                                                    |
| `@i18n-works/bundler-webpack`   | You want only the standalone webpack plugin.                            | The `i18nWorks()` webpack plugin and `createWebpackPlugin()`.                                                                                                                       |
| `@i18n-works/bundler-rspack`    | You want only the standalone rspack plugin.                             | The `i18nWorks()` rspack plugin.                                                                                                                                                    |
| `@i18n-works/bundler-bun`       | You want only the standalone `Bun.build` plugin.                        | The `i18nWorks()` Bun plugin.                                                                                                                                                       |
| `@i18n-works/bundler-parcel`    | Your project builds with Parcel 2.                                      | The Parcel 2 resolver, transformer and `i18nWorks()` config helper.                                                                                                                 |
| `@i18n-works/bundler-turbopack` | Your Next.js project builds with Turbopack.                             | The Turbopack loaders, virtual runtime alias, `i18nWorks()` and `withTurbopack()`.                                                                                                  |
| `@i18n-works/unplugin`          | You write an integration for another bundler.                           | The bundler-neutral plugin, lazy config loaders and `BundlerRunner`, built on [unplugin](https://github.com/unjs/unplugin).                                                         |
| `@i18n-works/core`              | You write a tool on the shared catalogue engine.                        | The framework-neutral engine: catalogues, registries, locale files, options and shared types.                                                                                       |
| `@i18n-works/runtime`           | You need browser locale loading or formatting without the build engine. | The browser runtime: locale loaders, ICU formatting and message lookup.                                                                                                             |
| `@i18n-works/compiler`          | You build a source extractor or transform.                              | Source parsing (via `oxc-parser`), extraction, source adapters and source rewrites.                                                                                                 |
| `@i18n-works/providers`         | You configure or implement AI translation providers.                    | Anthropic, Gemini, OpenAI-compatible and fallback provider implementations.                                                                                                         |
| `@i18n-works/cli`               | You use or embed the `i18n-works` command-line tools.                   | Browse, translate, prune and report commands.                                                                                                                                       |
| `@i18n-works/framework-svelte`  | Your project extracts `t()` calls from `.svelte` files.                 | The Svelte source adapter.                                                                                                                                                          |
| `@i18n-works/framework-vue`     | Your project extracts `t()` calls from `.vue` files.                    | The Vue source adapter.                                                                                                                                                             |
| `@i18n-works/framework-astro`   | Your project extracts `t()` calls from `.astro` files.                  | The Astro source adapter.                                                                                                                                                           |
| `@i18n-works/framework-analog`  | Your project uses AnalogJS / Angular with Vite.                         | The AnalogJS Vite plugin and Angular template adapter.                                                                                                                              |
| `@i18n-works/framework-next`    | Your project uses Next.js with webpack.                                 | The `withI18nWorks()` Next.js configuration adapter.                                                                                                                                |
| `@i18n-works/cms-wordpress`     | Your JavaScript app reads content from WordPress.                       | A framework-neutral WordPress REST API client. No PHP runtime or PHP development tools are required.                                                                                |

## How they depend on each other

```text
i18n-works
├── @i18n-works/unplugin ──> @i18n-works/core, @i18n-works/compiler, @i18n-works/providers, @i18n-works/runtime
├── @i18n-works/core ──> @i18n-works/runtime
├── @i18n-works/runtime
├── @i18n-works/compiler ──> @i18n-works/core (uses oxc-parser directly)
├── @i18n-works/providers ──> @i18n-works/core
└── @i18n-works/cli ──> @i18n-works/core, @i18n-works/compiler, @i18n-works/unplugin

Optional framework adapters (install only when needed):
@i18n-works/framework-svelte ──> @i18n-works/compiler
@i18n-works/framework-vue    ──> @i18n-works/compiler
@i18n-works/framework-astro  ──> @i18n-works/compiler
@i18n-works/framework-analog ──> @i18n-works/compiler, @i18n-works/core, @i18n-works/runtime, @i18n-works/unplugin
@i18n-works/framework-next   ──> @i18n-works/bundler-webpack, @i18n-works/runtime
@i18n-works/cms-wordpress     ──> no i18n-works runtime dependency

Standalone bundler plugins:
@i18n-works/bundler-vite      ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-esbuild   ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-rollup    ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-webpack   ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-rspack    ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-bun       ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-parcel    ──> @i18n-works/compiler, @i18n-works/core, @i18n-works/runtime, @i18n-works/unplugin
@i18n-works/bundler-turbopack ──> @i18n-works/compiler, @i18n-works/core, @i18n-works/runtime, @i18n-works/unplugin
```

`i18n-works` installs only the engine, compiler, providers, runtime, shared unplugin layer and CLI. It does not pull in Vite, webpack, Vue, Svelte, Astro, AnalogJS or Next.js packages. When you install `@i18n-works/framework-svelte`, `@i18n-works/framework-vue` or `@i18n-works/framework-astro`, `@i18n-works/unplugin` loads the matching adapter automatically when it parses files of that kind. [`i18n-works.config.js`](../../configuration/plugin-options/) has no option for adding custom adapters.

All twenty-one packages share one version number, and internal dependencies pin that exact version. A single install therefore never mixes versions. See [Versioning and releases](../versioning/).

## Peer dependencies

Peer dependencies are not installed as part of i18n-works. Your package manager normally installs required peers for you. Install an optional peer yourself when your project uses that bundler or framework.

| Package                         | Peer dependency                         | Required | Needed for                             |
| ------------------------------- | --------------------------------------- | -------- | -------------------------------------- |
| `i18n-works`                    | `vite` `>=4.4.0`                        | No       | Using `i18n-works/vite`.               |
| `i18n-works`                    | `esbuild` `>=0.17.0`                    | No       | Using `i18n-works/esbuild`.            |
| `i18n-works`                    | `rollup` `>=4.0.0`                      | No       | Using `i18n-works/rollup`.             |
| `i18n-works`                    | `webpack` `>=5.61.0`                    | No       | Using `i18n-works/webpack`.            |
| `i18n-works`                    | `@rspack/core` `>=2.0.0`                | No       | Using `i18n-works/rspack`.             |
| `@i18n-works/unplugin`          | `@i18n-works/framework-svelte`          | No       | `.svelte` files that import `t()`.     |
| `@i18n-works/unplugin`          | `@i18n-works/framework-vue`             | No       | `.vue` files that import `t()`.        |
| `@i18n-works/unplugin`          | `@i18n-works/framework-astro`           | No       | `.astro` files that import `t()`.      |
| `@i18n-works/bundler-vite`      | `vite` `>=4.4.0`                        | Yes      | Running the build.                     |
| `@i18n-works/bundler-esbuild`   | `esbuild` `>=0.17.0`                    | Yes      | Running the build.                     |
| `@i18n-works/bundler-rollup`    | `rollup` `>=4.0.0`                      | Yes      | Running the build.                     |
| `@i18n-works/bundler-webpack`   | `webpack` `>=5.61.0`                    | Yes      | Running the build.                     |
| `@i18n-works/bundler-rspack`    | `@rspack/core` `>=2.0.0`                | Yes      | Running the build.                     |
| `@i18n-works/bundler-bun`       | `bun` `>=1.2.22`                        | Yes      | Running the build.                     |
| `@i18n-works/bundler-parcel`    | `@parcel/core` `>=2.9.0`                | Yes      | Running the Parcel 2 build.            |
| `@i18n-works/bundler-turbopack` | `next` `>=15.3.0`                       | No       | Running Next.js Turbopack builds.      |
| `@i18n-works/framework-svelte`  | `svelte` `>=5.0.0`                      | No       | `.svelte` files that import `t()`.     |
| `@i18n-works/framework-vue`     | `vue` `>=3.0.0`                         | No       | `.vue` files that import `t()`.        |
| `@i18n-works/framework-astro`   | `@astrojs/compiler` `>=2.4.0`           | No       | `.astro` files that import `t()`.      |
| `@i18n-works/framework-analog`  | `vite` `>=4.4.0`                        | Yes      | Running the AnalogJS Vite build.       |
| `@i18n-works/framework-analog`  | `@analogjs/vite-plugin-angular` `>=1.0` | No       | AnalogJS / Angular Vite compilation.   |
| `@i18n-works/framework-analog`  | `@angular/compiler` `>=19.0.0`          | No       | Inline and external Angular templates. |
| `@i18n-works/framework-next`    | `next` `>=15.0.0`                       | No       | Next.js webpack integration.           |

An optional peer is loaded only when a file of its kind is parsed. If it is missing, the build fails with a message that names the package to install.

## Install

### A Vite project

Install `i18n-works`, import the plugin from `i18n-works/vite`, and follow the [installation guide](../../getting-started/installation/) for your framework:

```sh
npm install -D i18n-works
```

If the project has `.svelte`, `.vue` or `.astro` files that import `t()`, install the matching framework adapter and compiler covered in the framework guide: [Svelte](../../getting-started/installation/svelte/), [Vue](../../getting-started/installation/vue/) or [Astro](../../getting-started/installation/astro/).

### An esbuild project

Install `i18n-works` (and import from `i18n-works/esbuild`), or install the standalone `@i18n-works/bundler-esbuild` package alongside `esbuild`:

```sh
npm install -D i18n-works esbuild
```

Add the plugin to your esbuild build. The [esbuild guide](../../getting-started/installation/esbuild/) has the full setup.

### A Rollup project

Install `i18n-works` (and import from `i18n-works/rollup`), `rollup`, and `@rollup/plugin-node-resolve` (or use `@i18n-works/bundler-rollup` standalone):

```sh
npm install -D i18n-works rollup @rollup/plugin-node-resolve
```

Add the plugin to your Rollup build. The [Rollup guide](../../getting-started/installation/rollup/) has the full setup.

### A webpack project

Install `i18n-works` (and import from `i18n-works/webpack`) alongside `webpack`, or install `@i18n-works/bundler-webpack` standalone:

```sh
npm install -D i18n-works webpack
```

Add the plugin to your webpack config. The [webpack guide](../../getting-started/installation/webpack/) has the full setup.

### An rspack project

Install `i18n-works` (and import from `i18n-works/rspack`) alongside `@rspack/core`, or install `@i18n-works/bundler-rspack` standalone:

```sh
npm install -D i18n-works @rspack/core
```

Add the plugin to your rspack config. The [rspack guide](../../getting-started/installation/rspack/) has the full setup.

### A Bun project

Install `i18n-works` (and import from `i18n-works/bun`), or install `@i18n-works/bundler-bun` standalone. Bun has its own bundler, so no separate bundler package is needed:

```sh
bun add -d i18n-works
```

Add the plugin to your `Bun.build` call. The [Bun guide](../../getting-started/installation/bun/) has the full setup.

### A Parcel 2 project

Install `@i18n-works/bundler-parcel` and `parcel` (add `i18n-works` too if you want provider helpers and the `i18n-works` CLI):

```sh
npm install -D @i18n-works/bundler-parcel parcel i18n-works
```

Register the resolver and transformer in `.parcelrc`. The [Parcel 2 guide](../../getting-started/installation/parcel/) has the full setup.

### A Turbopack (Next.js) project

Install `@i18n-works/bundler-turbopack` (add `i18n-works` too for provider helpers, `i18n-works/client` types, and the `i18n-works` CLI) in your Next.js 15.3+ or 16 project:

```sh
npm install -D @i18n-works/bundler-turbopack i18n-works
```

Pass `i18nWorks()` to `turbopack` in `next.config.mjs`. The [Turbopack guide](../../getting-started/installation/turbopack/) has the full setup.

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
npm install @i18n-works/framework-svelte svelte
```

```js
import { extractMessages } from "@i18n-works/compiler";
import { svelteAdapter } from "@i18n-works/framework-svelte";

const messages = extractMessages(source, "Button.svelte", undefined, [svelteAdapter]);
```

If the project also installs `i18n-works`, use the same version for every `@i18n-works/*` package, so they match.
