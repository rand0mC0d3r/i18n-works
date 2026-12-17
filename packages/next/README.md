# @i18n-works/next

The Next.js integration for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It supports both **Turbopack** (default in Next.js 16, available from Next.js 15.3+) and **webpack** (`next build --webpack` / `next dev --webpack`).

```sh
npm install -D @i18n-works/next i18n-works
```

## Turbopack (Next.js 15.3+ / 16)

Pass `i18nWorks()` from `@i18n-works/next/turbopack` to the top-level `turbopack` option in `next.config.mjs` (or merge with existing Turbopack settings using `withTurbopack()`):

```js title="next.config.mjs"
import i18nWorks from "@i18n-works/next/turbopack";

export default {
  turbopack: i18nWorks(),
};
```

If you already configure `turbopack.rules` or `turbopack.resolveAlias`, merge them with `withTurbopack()`:

```js title="next.config.mjs"
import { withTurbopack } from "@i18n-works/next";

export default {
  turbopack: withTurbopack({
    resolveAlias: {
      "@components": "./src/components",
    },
  }),
};
```

## Webpack (`next --webpack`)

Wrap your Next.js config with `withI18nWorks()` from `@i18n-works/next`:

```js title="next.config.mjs"
import { withI18nWorks } from "@i18n-works/next";

export default withI18nWorks({
  reactStrictMode: true,
});
```

Next.js Turbopack does not execute webpack plugins, so pass `--webpack` when using `withI18nWorks()`:

```sh
next dev --webpack
next build --webpack
```

## Usage

Import `t` in your Server or Client Components, exactly as with any other bundler:

```tsx title="app/page.tsx"
import { t } from "virtual:i18n-works";

export default function Home() {
  return <h1>{t("Save")}</h1>;
}
```

Put your plugin options in `i18n-works.config.js` at the project root. Include `app/**` or `pages/**` if your Next.js files do not live under `src/`. See [plugin options](https://www.i18n-works.com/configuration/plugin-options/) for the full list.

## Cold builds and watch mode (Turbopack)

Because Turbopack's Rust filesystem graph resolves dynamic catalogue imports relative to `.i18n-works/locales/*.json`, commit `.i18n-works/` (or populate it once with `npx i18n-works` / `translate()`) before the first `next build` if `.i18n-works/` does not exist yet.

During `next dev`, the loaders register `.i18n-works/locales/*.json` and `i18n-works.config.js` via `this.addDependency()`, so edits to catalogues or config trigger automatic reloads.

## Dependencies

It depends on `@i18n-works/build`, `@i18n-works/compiler`, `@i18n-works/core`, `@i18n-works/runtime`, and [`@i18n-works/unplugin`](https://www.npmjs.com/package/@i18n-works/unplugin). Reference `/// <reference types="@i18n-works/next/client" />` for `virtual:i18n-works` TypeScript types. Keep versions compatible across `@i18n-works/*`.

## Peer dependencies

| Peer dependency | Version    | Notes                                                         |
| --------------- | ---------- | ------------------------------------------------------------- |
| `next`          | `>=15.0.0` | Optional peer. Turbopack support requires Next.js `>=15.3.0`. |
