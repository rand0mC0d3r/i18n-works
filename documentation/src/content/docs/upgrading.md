---
title: Upgrading
description: Breaking entry-point, CLI binary, and runtime import changes when upgrading i18n-works.
icon: up-arrow
---

## Package consolidation and short names

- **Thin bundler packages removed.** `@i18n-works/bundler-vite`, `@i18n-works/bundler-esbuild`, `@i18n-works/bundler-rollup`, `@i18n-works/bundler-webpack`, `@i18n-works/bundler-rspack`, and `@i18n-works/bundler-bun` have been removed. Import directly from `i18n-works/vite`, `i18n-works/esbuild`, `i18n-works/rollup`, `i18n-works/webpack`, `i18n-works/rspack`, or `i18n-works/bun`.
- **Next.js and Turbopack unified into `@i18n-works/next`.** `@i18n-works/framework-next` and `@i18n-works/bundler-turbopack` have merged into `@i18n-works/next`. Use `withI18nWorks()` from `@i18n-works/next` for webpack builds, `withTurbopack()` from `@i18n-works/next` or `@i18n-works/next/turbopack` for Turbopack builds, and `@i18n-works/next/runtime` for the Turbopack runtime alias.
- **Parcel 2 and framework adapter packages renamed.** Replace `@i18n-works/bundler-parcel` with `@i18n-works/parcel` (including your `.parcelrc` resolver and transformer entries), and replace `@i18n-works/framework-svelte`, `@i18n-works/framework-vue`, `@i18n-works/framework-astro`, and `@i18n-works/framework-analog` with `@i18n-works/svelte`, `@i18n-works/vue`, `@i18n-works/astro`, and `@i18n-works/analog`.
- **`tpick` and compiler helpers moved off the root `i18n-works` entry.** Import `tpick` from `i18n-works/runtime` (or `@i18n-works/runtime`), and import source extraction/transform helpers from `i18n-works/compiler` (or `@i18n-works/compiler`). The root `i18n-works` entry now stays lightweight for `i18n-works.config.js` (`defineConfig`, provider helpers, `locales`, `PartialTranslationError` and types).

## Bundler-neutral umbrella, CLI rename, and runtime imports

- **Vite plugin import moved to `i18n-works/vite`.** `i18n-works` is now bundler-neutral and no longer has a default Vite export on `.`. Update `import i18nWorks from "i18n-works"` to `import i18nWorks from "i18n-works/vite"`. Other bundlers can also import directly from `i18n-works/esbuild`, `i18n-works/rollup`, `i18n-works/webpack`, `i18n-works/rspack`, or `i18n-works/bun` without pulling in Vite. Internal config loaders (`loadViteConfig`, `loadEsbuildConfig`, `loadRollupConfig`) and `createWebpackPlugin` are no longer exposed on bundler subpaths; custom integrations import build orchestration from `@i18n-works/build`.
- **CLI binary renamed from `vite-i18n` to `i18n-works`.** Replace `npx vite-i18n` / `vite-i18n` in scripts and CI with `npx i18n-works` / `i18n-works`.
- **Runtime helpers consolidated under `i18n-works/runtime` and `@i18n-works/runtime`.** The duplicate `i18n-works/tools` and `@i18n-works/core/runtime` subpaths have been removed. Update imports such as `import { tpick } from "i18n-works/tools"` to `import { tpick } from "i18n-works/runtime"`.
- **Virtual module types available via `i18n-works/client`.** Add `/// <reference types="i18n-works/client" />` in a `.d.ts` file (or `"types": ["i18n-works/client"]` in `tsconfig.json`; also available on `@i18n-works/runtime/client`, `@i18n-works/next/client`, `@i18n-works/parcel/client`, and `@i18n-works/analog/client`) instead of manually declaring `virtual:i18n-works`.
- **No `rolldown` peer dependency.** `@i18n-works/compiler` now uses `oxc-parser` directly; remove manual `rolldown` installs added only for `i18n-works`.

## Earlier migrations

Options moved from `i18nWorks({...})` in `vite.config.ts` to `i18n-works.config.js`. Move the object to the config file's default export and change the call to `i18nWorks()`. The plugin throws if it still receives an argument.

Message matching uses a fingerprint of the source text alone, so every stored entry stops matching once and gets a new ID. The first build after upgrading re-translates every message and calls your provider again, which costs API spend. The old flat locale files and `*.sources.json` sidecars are not read and are deleted. Registry entries from before the upgrade become orphans and are pruned after `orphanRetentionMinutes`.

This page covers the changes that need action. For a complete list, read the **BREAKING CHANGES** section of each [GitHub Release](https://github.com/rand0mC0d3r/i18n-works/releases). [Versioning and releases](../reference/versioning/) explains how a breaking change sets the version number.
