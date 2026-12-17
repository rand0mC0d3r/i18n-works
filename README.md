<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/logo-wordmark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="images/logo-wordmark-light.svg" />
    <img src="images/sss5.png" alt="i18n-works" width="420" />
  </picture>
</p>

<div align="center">
  <img src="https://img.shields.io/npm/v/i18n-works.svg" alt="npm version">
  <img src="https://img.shields.io/node/v/i18n-works.svg" alt="Node.js version">
  <img src="https://img.shields.io/github/v/release/rand0mC0d3r/i18n-works.svg" alt="GitHub release">
  <img src="https://img.shields.io/github/last-commit/rand0mC0d3r/i18n-works/main.svg" alt="Last commit">
  <img src="https://img.shields.io/github/license/rand0mC0d3r/i18n-works.svg" alt="License">
  <img src="https://github.com/rand0mC0d3r/i18n-works/actions/workflows/release.yml/badge.svg?branch=main" alt="Release">
  <img src="https://img.shields.io/badge/%20%20%F0%9F%93%A6%F0%9F%9A%80-semantic--release-e10079.svg" alt="semantic-release">
</div>

# i18n-works: engine & CLI tools & 🤖

![i18n-works](images/presentation/hero-showcase.jpg)

A bundler-independent i18n engine and CLI tools for AI-powered internationalization (i18n) and localization. It extracts user-facing strings from your code, assigns stable IDs, and translates them using an AI provider. The engine supports both build-time and run-time localization. Plugins for Vite, esbuild, Rollup, webpack, rspack, Bun, Parcel 2 and Turbopack connect it to your build, and framework adapters handle framework-specific source files.

- Bundler-independent: one engine, with plugins for Vite, esbuild, Rollup, webpack, rspack, Bun, Parcel 2 and Turbopack.
- Framework-neutral WordPress REST integration: `@i18n-works/cms-wordpress` can read posts, pages and custom REST endpoints without PHP tooling.
- Works with React, Next.js, Preact, Solid, Svelte, Vue, Astro, AnalogJS, TanStack Start, React Router 8, Lit, Web Components and plain TypeScript.
- Supports multiple AI providers for translation, including OpenAI and others.
- Provides a simple API for developers to mark strings for translation and handle pluralization, context, and conditional translations.
- Offers a CLI tool for managing translations, generating translation files, and integrating with your build process.

[**Read the docs >>**](https://www.i18n-works.com/)

## Compatibility

Bundler support and framework support are separate. Pick the plugin for your build tool, and check the framework list separately. The [framework support](https://www.i18n-works.com/reference/framework-support/) page lists the tested combinations, and the framework rows were built with `vite build` or `astro build`.

### Bundlers

The shared engine lives in `@i18n-works/core`; source compilation, AI providers, browser runtime and CLI code live in `@i18n-works/compiler`, `@i18n-works/providers`, `@i18n-works/runtime` and `@i18n-works/cli`. The bundler-neutral `i18n-works` umbrella package exports Vite, esbuild, Rollup, webpack, rspack and Bun plugins as subpaths (all bundler peers are optional), alongside standalone `@i18n-works/bundler-*` packages; all of them share `@i18n-works/unplugin`.

| Bundler   | Plugin import / package                                |
| --------- | ------------------------------------------------------ |
| Vite      | `i18n-works/vite`, or `@i18n-works/bundler-vite`       |
| esbuild   | `i18n-works/esbuild`, or `@i18n-works/bundler-esbuild` |
| Rollup    | `i18n-works/rollup`, or `@i18n-works/bundler-rollup`   |
| webpack   | `i18n-works/webpack`, or `@i18n-works/bundler-webpack` |
| rspack    | `i18n-works/rspack`, or `@i18n-works/bundler-rspack`   |
| Bun       | `i18n-works/bun`, or `@i18n-works/bundler-bun`         |
| Parcel 2  | `@i18n-works/bundler-parcel`                           |
| Turbopack | `@i18n-works/bundler-turbopack`                        |

Next.js is supported with Turbopack through `@i18n-works/bundler-turbopack`, or with webpack through `@i18n-works/framework-next`.

### Frameworks

![i18n-works](images/presentation/frameworks.png)

The engine reads `.tsx`, `.jsx`, `.ts` and `.js` files for every framework. The framework adapters are separate optional packages: `@i18n-works/framework-svelte` reads `.svelte` files, `@i18n-works/framework-vue` reads `.vue` files, `@i18n-works/framework-astro` reads `.astro` files, `@i18n-works/framework-analog` integrates AnalogJS / Angular with Vite (including inline and external templates), and `@i18n-works/framework-next` integrates Next.js with webpack. Install only the adapter your project uses, so React and plain Vite projects do not pull in Vue, Svelte, Astro, AnalogJS or Next.js packages.

---

## TL;DR / Crash Course for impatient developers

The plugin extracts the strings passed to the exposed functions (like `t()`, `tt()`, `tauto()`, and `tpick()`), assigns stable IDs, and translates them with your chosen AI provider. Use the build or runtime delivery mode to get localized bundles.

**Remember**:

- Life is short, write anywhere, from root context to nested components.
- Add the plugin for your bundler (Vite shown in `vite.config.ts`), put the options in `i18n-works.config.js`, add an AI key, configure the target languages and let it happen.
- Wrap your user-facing strings simply with `t()` and don't worry about the rest.

**Imports** - _Use as needed_:

```ts
import { tpick } from "i18n-works/runtime";
import { t, tauto, tt } from "virtual:i18n-works";
```

**t()** - _Write anything user-facing that needs to be localized_:

```ts
t("Hello, world!");
```

**tt()** - _Translate strings with pluralization support. Provide template and count, and optionally a context for the translation_:

```ts
tt("{count} hours", { count: 5 }, "Use 'Many many hours' when count >= 6");
```

**tauto()** - _Translate templates with context-aware instructions_:

```ts
tauto("Hello, {name}!", { name: "cat" }, "Act silly");
tauto("Hello  user!", "Greet a child");
```

**tpick()** - _Like select as devex-sugar, concise conditional translation selection_:

```ts
tpick(
  { role },
  {
    admin: t("Administrator"),
    editor: t("Editor"),
  },
);
```

---

## Known Limitations

- The project is currently in beta, so some configuration options and file formats may change.
- Bundlers: Vite, esbuild, Rollup, webpack, rspack, Bun, Parcel 2 and Turbopack are supported. Next.js uses `@i18n-works/bundler-turbopack` for Turbopack builds or `@i18n-works/framework-next` for webpack builds.
- Frameworks: Vue support is tested with `vue` 3.5.47 only. See [framework support](https://www.i18n-works.com/reference/framework-support/) for the frameworks that were tested.
- Most of your copy should not live in JSX, as only string literals passed to `t()` are extracted.
- AI-generated translations are only for new or changed messages; existing translations are never overwritten silently.
- Review the [documentation](https://www.i18n-works.com/) for the latest updates and limitations.
