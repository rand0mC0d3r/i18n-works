![i18n-works](images/sss5.png)

<div align="center">
  <img src="https://img.shields.io/npm/v/i18n-works.svg" alt="npm version">
  <img src="https://img.shields.io/node/v/i18n-works.svg" alt="Node.js version">
  <img src="https://img.shields.io/github/v/release/rand0mC0d3r/i18n-works.svg" alt="GitHub release">
  <img src="https://img.shields.io/github/last-commit/rand0mC0d3r/i18n-works/main.svg" alt="Last commit">
  <img src="https://img.shields.io/github/license/rand0mC0d3r/i18n-works.svg" alt="License">
  <img src="https://github.com/rand0mC0d3r/i18n-works/actions/workflows/release.yml/badge.svg?branch=main" alt="Release">
  <img src="https://img.shields.io/badge/%20%20%F0%9F%93%A6%F0%9F%9A%80-semantic--release-e10079.svg" alt="semantic-release">
</div>

# i18n-works (Vite-plugin) & CLI tools & 🤖

![i18n-works](images/banner.png)

A Vite plugin, plugins for esbuild, Rollup, webpack and rspack, and CLI tools for AI-powered internationalization (i18n) and localization. It extracts user-facing strings from your code, assigns stable IDs, and translates them using an AI provider. The plugin supports both build-time and run-time localization, making it easy to manage translations in your project.

- Framework-agnostic, works with any frontend framework that uses Vite.
- Supports multiple AI providers for translation, including OpenAI and others.
- Provides a simple API for developers to mark strings for translation and handle pluralization, context, and conditional translations.
- Offers a CLI tool for managing translations, generating translation files, and integrating with your build process.

[**Read the docs >>**](https://rand0mc0d3r.github.io/i18n-works/)

## Your favorite frameworks, supported

![i18n-works](images/frameworks.png)

The engine lives in `@i18n-works/core`. The framework adapters are separate packages, `@i18n-works/framework-svelte` and `@i18n-works/framework-astro`. The bundler-neutral build logic lives in `@i18n-works/unplugin`, which the Vite plugin (`i18n-works`, or `@i18n-works/bundler-vite`), the esbuild plugin (`@i18n-works/bundler-esbuild`) and the Rollup plugin (`@i18n-works/bundler-rollup`), the webpack plugin (`@i18n-works/bundler-webpack`) and the rspack plugin (`@i18n-works/bundler-rspack`) all use. `i18n-works` depends on all of them and registers Svelte and Astro by default, so most Vite projects only install `i18n-works`.

---

## TL;DR / Crash Course for impatient developers

The plugin extracts the strings passed to the exposed functions (like `t()`, `tt()`, `tauto()`, and `tpick()`), assigns stable IDs, and translates them with your chosen AI provider. Use the build or runtime delivery mode to get localized bundles.

**Remember**:

- Life is short, write anywhere, from root context to nested components.
- Configure Vite with the plugin in `vite.config.ts`, and put the options in `vite-i18n.config.js`. Add an AI key, configure the target languages and let it happen.
- Wrap your user-facing strings simply with `t()` and don't worry about the rest.

**Imports** - _Use as needed_:

```ts
import { tpick } from "i18n-works/tools";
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

- The plugin is currently in beta, so some configuration options and file formats may change.
- Only Vite, esbuild, Rollup, webpack and rspack are supported as bundlers. Next.js is not. Vue (`.vue` files) is not supported. See [framework support](https://rand0mc0d3r.github.io/i18n-works/reference/framework-support/) for the platforms that were tested.
- Most of your copy should not live in JSX, as only string literals passed to `t()` are extracted.
- AI-generated translations are only for new or changed messages; existing translations are never overwritten silently.
- Review the [documentation](https://rand0mc0d3r.github.io/i18n-works/) for the latest updates and limitations.
