---
title: Packages
description: The npm packages behind i18n-works, what each one holds, how they depend on each other, their peer dependencies, and which ones to install.
icon: npm
---

![Modular architecture of the 21 i18n-works npm packages across bundler plugins, shared engine, framework adapters and CMS integrations](../../../assets/i18n-works/packages-architecture.jpg)

i18n-works is published as twenty-one npm packages. React, Preact, Solid, Lit, Web Components and plain TypeScript projects on Vite install only `i18n-works`; framework adapters, CMS integrations and other bundlers are installed only when you use them.

## The packages

| Package                         | Install it when                                                         | What it holds                                                                                                             |
| ------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `i18n-works`                    | Your project uses Vite. This is the plugin and the CLI.                 | The `i18nWorks()` plugin (re-exported from `@i18n-works/bundler-vite`), the `vite-i18n` CLI and the runtime entry points. |
| `@i18n-works/bundler-vite`      | You want the Vite plugin without the CLI.                               | The `i18nWorks()` Vite plugin.                                                                                            |
| `@i18n-works/bundler-esbuild`   | Your project builds with esbuild.                                       | The `i18nWorks()` esbuild plugin.                                                                                         |
| `@i18n-works/bundler-rollup`    | Your project builds with Rollup.                                        | The `i18nWorks()` Rollup plugin.                                                                                          |
| `@i18n-works/bundler-webpack`   | Your project builds with webpack.                                       | The `i18nWorks()` webpack plugin.                                                                                         |
| `@i18n-works/bundler-rspack`    | Your project builds with rspack.                                        | The `i18nWorks()` rspack plugin.                                                                                          |
| `@i18n-works/bundler-bun`       | Your project builds with `Bun.build`.                                   | The `i18nWorks()` Bun plugin.                                                                                             |
| `@i18n-works/bundler-parcel`    | Your project builds with Parcel 2.                                      | The Parcel 2 resolver, transformer and `i18nWorks()` config helper.                                                       |
| `@i18n-works/bundler-turbopack` | Your Next.js project builds with Turbopack.                             | The Turbopack loaders, virtual runtime alias, `i18nWorks()` and `withTurbopack()`.                                        |
| `@i18n-works/unplugin`          | You write an integration for another bundler.                           | The bundler-neutral plugin and `BundlerRunner`, built on [unplugin](https://github.com/unjs/unplugin).                    |
| `@i18n-works/core`              | You write a tool on the shared catalogue engine.                        | The framework-neutral engine: catalogues, registries, locale files, options and shared types.                             |
| `@i18n-works/runtime`           | You need browser locale loading or formatting without the build engine. | The browser runtime: locale loaders, ICU formatting and message lookup.                                                   |
| `@i18n-works/compiler`          | You build a source extractor or transform.                              | Source parsing, extraction, source adapters and source rewrites.                                                          |
| `@i18n-works/providers`         | You configure or implement AI translation providers.                    | Anthropic, Gemini, OpenAI-compatible and fallback provider implementations.                                               |
| `@i18n-works/cli`               | You use or embed the `vite-i18n` command-line tools.                    | Browse, translate, prune and report commands.                                                                             |
| `@i18n-works/framework-svelte`  | Your project extracts `t()` calls from `.svelte` files.                 | The Svelte source adapter.                                                                                                |
| `@i18n-works/framework-vue`     | Your project extracts `t()` calls from `.vue` files.                    | The Vue source adapter.                                                                                                   |
| `@i18n-works/framework-astro`   | Your project extracts `t()` calls from `.astro` files.                  | The Astro source adapter.                                                                                                 |
| `@i18n-works/framework-analog`  | Your project uses AnalogJS / Angular with Vite.                         | The AnalogJS Vite plugin and Angular template adapter.                                                                    |
| `@i18n-works/framework-next`    | Your project uses Next.js with webpack.                                 | The `withI18nWorks()` Next.js configuration adapter.                                                                      |
| `@i18n-works/cms-wordpress`     | Your JavaScript app reads content from WordPress.                       | A framework-neutral WordPress REST API client. No PHP runtime or PHP development tools are required.                      |

## How they depend on each other

```text
i18n-works
├── @i18n-works/bundler-vite ──> @i18n-works/core, @i18n-works/unplugin
├── @i18n-works/unplugin ──> @i18n-works/core, @i18n-works/compiler, @i18n-works/providers, @i18n-works/runtime
├── @i18n-works/core ──> @i18n-works/runtime
├── @i18n-works/runtime
├── @i18n-works/compiler ──> @i18n-works/core
├── @i18n-works/providers ──> @i18n-works/core
└── @i18n-works/cli ──> @i18n-works/bundler-vite, @i18n-works/core, @i18n-works/compiler, @i18n-works/unplugin

Optional framework adapters (install only when needed):
@i18n-works/framework-svelte ──> @i18n-works/compiler
@i18n-works/framework-vue    ──> @i18n-works/compiler
@i18n-works/framework-astro  ──> @i18n-works/compiler
@i18n-works/framework-analog ──> @i18n-works/bundler-vite, @i18n-works/compiler, @i18n-works/core, @i18n-works/runtime, @i18n-works/unplugin
@i18n-works/framework-next   ──> @i18n-works/bundler-webpack, @i18n-works/runtime
@i18n-works/cms-wordpress     ──> no i18n-works runtime dependency

Other bundler plugins:
@i18n-works/bundler-esbuild   ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-rollup    ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-webpack   ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-rspack    ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-bun       ──> @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-parcel    ──> @i18n-works/compiler, @i18n-works/core, @i18n-works/unplugin
@i18n-works/bundler-turbopack ──> @i18n-works/compiler, @i18n-works/core, @i18n-works/runtime, @i18n-works/unplugin
```

`i18n-works` installs only the Vite plugin, engine, compiler, providers, runtime and CLI. It does not pull in Vue, Svelte, Astro, AnalogJS or Next.js packages. When you install `@i18n-works/framework-svelte`, `@i18n-works/framework-vue` or `@i18n-works/framework-astro`, `@i18n-works/unplugin` loads the matching adapter automatically when it parses files of that kind. [`i18n-works.config.js`](../../configuration/plugin-options/) has no option for adding custom adapters.

All twenty-one packages share one version number, and internal dependencies pin that exact version. A single install therefore never mixes versions. See [Versioning and releases](../versioning/).

## Peer dependencies

Peer dependencies are not installed as part of i18n-works. Your package manager normally installs the required ones for you. Install an optional peer yourself when your project has files of that kind that import `t()`.

| Package                         | Peer dependency                         | Required | Needed for                                    |
| ------------------------------- | --------------------------------------- | -------- | --------------------------------------------- |
| `i18n-works`                    | `vite` `>=4.4.0`                        | Yes      | Running the build. Vite 8 is the most tested. |
| `i18n-works`                    | `rolldown` `>=1.0.0-rc.4`               | Yes      | Parsing JavaScript and TypeScript.            |
| `@i18n-works/unplugin`          | `@i18n-works/framework-svelte`          | No       | `.svelte` files that import `t()`.            |
| `@i18n-works/unplugin`          | `@i18n-works/framework-vue`             | No       | `.vue` files that import `t()`.               |
| `@i18n-works/unplugin`          | `@i18n-works/framework-astro`           | No       | `.astro` files that import `t()`.             |
| `@i18n-works/bundler-vite`      | `vite` `>=4.4.0`                        | Yes      | Running the build.                            |
| `@i18n-works/bundler-esbuild`   | `esbuild` `>=0.17.0`                    | Yes      | Running the build.                            |
| `@i18n-works/bundler-rollup`    | `rollup` `>=4.0.0`                      | Yes      | Running the build.                            |
| `@i18n-works/bundler-webpack`   | `webpack` `>=5.61.0`                    | Yes      | Running the build.                            |
| `@i18n-works/bundler-rspack`    | `@rspack/core` `>=2.0.0`                | Yes      | Running the build.                            |
| `@i18n-works/bundler-bun`       | `bun` `>=1.2.22`                        | Yes      | Running the build.                            |
| `@i18n-works/bundler-parcel`    | `@parcel/core` `>=2.9.0`                | Yes      | Running the Parcel 2 build.                   |
| `@i18n-works/bundler-turbopack` | `next` `>=15.3.0`                       | No       | Running Next.js Turbopack builds.             |
| `@i18n-works/compiler`          | `rolldown` `>=1.0.0-rc.4`               | Yes      | Parsing JavaScript and TypeScript.            |
| `@i18n-works/framework-svelte`  | `svelte` `>=5.0.0`                      | No       | `.svelte` files that import `t()`.            |
| `@i18n-works/framework-vue`     | `vue` `>=3.0.0`                         | No       | `.vue` files that import `t()`.               |
| `@i18n-works/framework-astro`   | `@astrojs/compiler` `>=2.4.0`           | No       | `.astro` files that import `t()`.             |
| `@i18n-works/framework-analog`  | `vite` `>=4.4.0`                        | Yes      | Running the AnalogJS Vite build.              |
| `@i18n-works/framework-analog`  | `@analogjs/vite-plugin-angular` `>=1.0` | No       | AnalogJS / Angular Vite compilation.          |
| `@i18n-works/framework-analog`  | `@angular/compiler` `>=19.0.0`          | No       | Inline and external Angular templates.        |
| `@i18n-works/framework-next`    | `next` `>=15.0.0`                       | No       | Next.js webpack integration.                  |

An optional peer is loaded only when a file of its kind is parsed. If it is missing, the build fails with a message that names the package to install.

## Install

### A Vite project

Install `i18n-works` and follow the [installation guide](../../getting-started/installation/) for your framework:

```sh
npm install -D i18n-works
```

If the project has `.svelte`, `.vue` or `.astro` files that import `t()`, install the matching framework adapter and compiler covered in the framework guide: [Svelte](../../getting-started/installation/svelte/), [Vue](../../getting-started/installation/vue/) or [Astro](../../getting-started/installation/astro/).

### An esbuild project

Install `@i18n-works/bundler-esbuild`, `esbuild` and `i18n-works`. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI:

```sh
npm install -D @i18n-works/bundler-esbuild esbuild i18n-works
```

Add the plugin to your esbuild build. The [esbuild guide](../../getting-started/installation/esbuild/) has the full setup.

### A Rollup project

Install `@i18n-works/bundler-rollup`, `rollup`, `i18n-works` and `@rollup/plugin-node-resolve`. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI. Rollup leaves that bare import external, so node-resolve must be listed in the build:

```sh
npm install -D @i18n-works/bundler-rollup rollup i18n-works @rollup/plugin-node-resolve
```

Add the plugin to your Rollup build. The [Rollup guide](../../getting-started/installation/rollup/) has the full setup.

### A webpack project

Install `@i18n-works/bundler-webpack`, `webpack` and `i18n-works`. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI:

```sh
npm install -D @i18n-works/bundler-webpack webpack i18n-works
```

Add the plugin to your webpack config. The [webpack guide](../../getting-started/installation/webpack/) has the full setup.

### An rspack project

Install `@i18n-works/bundler-rspack`, `@rspack/core` and `i18n-works`. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI:

```sh
npm install -D @i18n-works/bundler-rspack @rspack/core i18n-works
```

Add the plugin to your rspack config. The [rspack guide](../../getting-started/installation/rspack/) has the full setup.

### A Bun project

Install `@i18n-works/bundler-bun` and `i18n-works`. Bun has its own bundler, so no separate bundler package is needed. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI:

```sh
bun add -d @i18n-works/bundler-bun i18n-works
```

Add the plugin to your `Bun.build` call. The [Bun guide](../../getting-started/installation/bun/) has the full setup.

### A Parcel 2 project

Install `@i18n-works/bundler-parcel`, `parcel` and `i18n-works`. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI:

```sh
npm install -D @i18n-works/bundler-parcel parcel i18n-works
```

Register the resolver and transformer in `.parcelrc`. The [Parcel 2 guide](../../getting-started/installation/parcel/) has the full setup.

### A Turbopack (Next.js) project

Install `@i18n-works/bundler-turbopack` and `i18n-works` in your Next.js 15.3+ or 16 project:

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

Install `@i18n-works/core` for catalogues and shared types. Add `@i18n-works/compiler` and `rolldown` for source extraction:

```sh
npm install @i18n-works/core @i18n-works/compiler rolldown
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
