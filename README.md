<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/logo-wordmark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="images/logo-wordmark-light.svg" />
    <img src="images/logo-wordmark.svg" alt="i18n-works" width="420" />
  </picture>
</p>

<p align="center">
  <a href="https://www.i18n-works.com/">Documentation</a> ·
  <a href="https://www.npmjs.com/package/i18n-works">npm</a> ·
  <a href="https://github.com/rand0mC0d3r/i18n-works/releases">Releases</a>
</p>

<p align="center">
  <img src="https://img.shields.io/npm/v/i18n-works.svg" alt="npm version" />
  <img src="https://img.shields.io/node/v/i18n-works.svg" alt="Node.js version" />
  <img src="https://img.shields.io/github/license/rand0mC0d3r/i18n-works.svg" alt="MIT license" />
</p>

# Ship the language. Not the baggage.

i18n-works finds the user-facing strings you mark in JavaScript and TypeScript, gives them stable IDs, and translates new or changed messages with an AI provider. Deliver the result as static localized bundles or load catalogs at runtime.

![i18n-works localization workflow](documentation/src/assets/i18n-works/flow.svg)

The same engine works across **Vite, Bun, esbuild, Parcel, Rollup, Rspack, Turbopack, and webpack**. Optional adapters add source-file support for frameworks such as Svelte, Vue, Astro, Angular, and Next.js.

> **Beta (Exiting March 2027):** Configuration and generated file formats may change. Review the [known limitations](https://www.i18n-works.com/reference/known-limitations/) and pin your version while the project is in beta.

## Quick start

Install the umbrella package and the plugin for your bundler. This example uses Vite:

```sh
pnpm add i18n-works
```

Create `i18n-works.config.js` in your project root:

```js
import { defineConfig } from "i18n-works";

export default defineConfig({
  sourceLocale: "en",
  locales: ["de", "fr"],
});
```

Add the plugin to `vite.config.ts`:

```ts
import i18nWorks from "i18n-works/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks()],
});
```

Mark the strings that should be translated:

```tsx
import { t } from "virtual:i18n-works";

export function Greeting() {
  return <h1>{t("Hello, world!")}</h1>;
}
```

Configure an AI provider and API key, then run your normal development or build command. The plugin extracts marked strings and the CLI manages translation catalogs. See the [Vite installation guide](https://www.i18n-works.com/getting-started/installation/vite/) for provider setup, delivery modes, and the complete configuration.

## How it fits together

1. **Mark copy** with `t()` and related helpers where user-facing text appears.
2. **Build or run the dev server.** A bundler plugin extracts strings and assigns stable IDs.
3. **Translate incrementally.** The configured provider handles new or changed messages outside the render path.
4. **Ship localized output.** Choose static bundles at build time or runtime catalog loading.

![Static and runtime localization delivery modes](documentation/src/assets/i18n-works/delivery-modes.svg)

## Supported tools

Bundler plugins and framework adapters are independent. Choose the plugin for your build tool, then add an adapter only when your framework uses a source format that needs one. Check the [tested framework combinations](https://www.i18n-works.com/reference/framework-support/) before choosing versions.

| Build tool | Plugin import                |
| ---------- | ---------------------------- |
| Vite       | `i18n-works/vite`            |
| Bun        | `i18n-works/bun`             |
| esbuild    | `i18n-works/esbuild`         |
| Parcel 2   | `@i18n-works/parcel`         |
| Rollup     | `i18n-works/rollup`          |
| Rspack     | `i18n-works/rspack`          |
| Turbopack  | `@i18n-works/next/turbopack` |
| webpack    | `i18n-works/webpack`         |

React, Preact, Solid, Lit, Web Components, and plain JavaScript or TypeScript use the shared engine. Optional adapters support Svelte (`.svelte`), Vue (`.vue`), Astro (`.astro`), AnalogJS/Angular templates, and Next.js integrations.

## Translation helpers

```ts
t("Save changes");

tt("{count} files", { count });

tauto("Welcome, {name}!", { name }, "Keep the tone warm and concise");

tpick(
  { role },
  {
    admin: t("Administrator"),
    editor: t("Editor"),
  },
);
```

`t()` marks a message, `tt()` handles pluralized templates, `tauto()` adds translation guidance, and `tpick()` selects a translated message from a value. Browse the [API guides](https://www.i18n-works.com/api/) for details.

## Packages and examples

This repository is a Bun workspace containing the engine, compiler, providers, runtime, CLI, bundler plugins, and framework adapters. Runnable projects for supported build tools and frameworks live in [`examples/`](examples/).

- [Documentation](https://www.i18n-works.com/)
- [Framework support matrix](https://www.i18n-works.com/reference/framework-support/)
- [Providers](https://www.i18n-works.com/providers/)
- [CLI reference](https://www.i18n-works.com/api/cli/)
- [Contributing guide](https://github.com/rand0mC0d3r/i18n-works/blob/main/documentation/src/content/docs/contributing/index.md)

## License

[MIT](LICENSE)
