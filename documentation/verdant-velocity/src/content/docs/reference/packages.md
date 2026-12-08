---
title: Packages
description: The four npm packages behind i18n-works, what each one holds, how they depend on each other, their peer dependencies, and which ones to install.
---

i18n-works is published as four npm packages. Most projects install only the first one.

## The packages

| Package              | Install it when                                                 | What it holds                                                                                |
| -------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `i18n-works`         | Always. This is the Vite plugin your project uses.              | The `i18nWorks()` plugin, the `vite-i18n` CLI and the runtime entry points.                  |
| `@i18n-works/core`   | You write your own tool on the engine, without the Vite plugin. | The framework-neutral engine: extraction, transforms, catalogues, providers and the runtime. |
| `@i18n-works/svelte` | Your own tool must extract `t()` calls from `.svelte` files.    | The Svelte source adapter.                                                                   |
| `@i18n-works/astro`  | Your own tool must extract `t()` calls from `.astro` files.     | The Astro source adapter.                                                                    |

## How they depend on each other

```text
i18n-works
├── @i18n-works/core
├── @i18n-works/svelte ──> @i18n-works/core
└── @i18n-works/astro  ──> @i18n-works/core
```

`i18n-works` installs the three `@i18n-works/*` packages, so you never need to install them alongside it. The Vite plugin also registers the Svelte and Astro adapters itself. [`vite-i18n.config.js`](../../configuration/plugin-options/) has no option for adding other adapters.

All four packages share one version number, and each one pins the others to that exact version. A single install therefore never mixes versions. See [Versioning and releases](../versioning/).

## Peer dependencies

Peer dependencies are not installed as part of i18n-works. Your package manager normally installs the required ones for you. Install an optional peer yourself when your project has files of that kind that import `t()`.

| Package              | Peer dependency               | Required | Needed for                                    |
| -------------------- | ----------------------------- | -------- | --------------------------------------------- |
| `i18n-works`         | `vite` `>=4.4.0`              | Yes      | Running the build. Vite 8 is the most tested. |
| `i18n-works`         | `rolldown` `>=1.0.0-rc.4`     | Yes      | Parsing JavaScript and TypeScript.            |
| `i18n-works`         | `svelte` `>=5.0.0`            | No       | `.svelte` files that import `t()`.            |
| `i18n-works`         | `@astrojs/compiler` `>=2.4.0` | No       | `.astro` files that import `t()`.             |
| `@i18n-works/core`   | `rolldown` `>=1.0.0-rc.4`     | Yes      | Parsing JavaScript and TypeScript.            |
| `@i18n-works/svelte` | `svelte` `>=5.0.0`            | No       | `.svelte` files that import `t()`.            |
| `@i18n-works/astro`  | `@astrojs/compiler` `>=2.4.0` | No       | `.astro` files that import `t()`.             |

An optional peer is loaded only when a file of its kind is parsed. If it is missing, the build fails with a message that names the package to install.

## Install

### A Vite project

Install `i18n-works` and follow the [installation guide](../../getting-started/installation/) for your framework:

```sh
npm install -D i18n-works
```

If the project has `.svelte` or `.astro` files that import `t()`, the framework guide covers the matching compiler: [Svelte](../../getting-started/installation/svelte/) or [Astro](../../getting-started/installation/astro/).

### Your own tool on the engine

Install `@i18n-works/core`. Add `rolldown` if your package manager does not install peer dependencies automatically:

```sh
npm install @i18n-works/core rolldown
```

The engine exports the functions the plugin uses, such as `extractMessages`, `transformSource` and `buildCatalogs`. To extract from `.svelte` files, add the adapter and pass it to `extractMessages` as the fourth argument:

```sh
npm install @i18n-works/svelte svelte
```

```js
import { extractMessages } from "@i18n-works/core";
import { svelteAdapter } from "@i18n-works/svelte";

const messages = extractMessages(source, "Button.svelte", undefined, [svelteAdapter]);
```

If the project also installs `i18n-works`, use the same version for every `@i18n-works/*` package, so they match.
