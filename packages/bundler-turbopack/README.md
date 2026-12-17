# @i18n-works/bundler-turbopack

The Turbopack plugin for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It extracts `t()` strings, translates them with your AI provider, and serves the `virtual:i18n-works` module to Turbopack builds in Next.js.

Use this package when your Next.js project builds with Turbopack instead of webpack. It reads the same `i18n-works.config.js` as the Vite and webpack plugins, so the options do not change.

```sh
npm install -D @i18n-works/bundler-turbopack i18n-works
```

Add `i18n-works` for provider helpers, `i18n-works/client` types, and the `i18n-works` CLI (`@i18n-works/runtime` is already a direct dependency of this package).

Pass `i18nWorks()` to the top-level `turbopack` option in `next.config.mjs` (or merge with existing Turbopack settings using `withTurbopack()`):

```js title="next.config.mjs"
import i18nWorks from "@i18n-works/bundler-turbopack";

export default {
  turbopack: i18nWorks(),
};
```

If you already configure `turbopack.rules` or `turbopack.resolveAlias`, merge them with `withTurbopack()`:

```js title="next.config.mjs"
import { withTurbopack } from "@i18n-works/bundler-turbopack";

export default {
  turbopack: withTurbopack({
    resolveAlias: {
      "@components": "./src/components",
    },
  }),
};
```

Then import `t` in your Server or Client Components, exactly as with the Vite plugin:

```tsx title="app/page.tsx"
import { t } from "virtual:i18n-works";

export default function Home() {
  return <h1>{t("Save")}</h1>;
}
```

`i18nWorks()` takes no arguments. Passing options throws an error that points to `i18n-works.config.js`.

## Options

Put every option in `i18n-works.config.js` at the project root, as a default export. Include `app/**` or `pages/**` if your Next.js files do not live under `src/`. See [plugin options](https://www.i18n-works.com/configuration/plugin-options/) for the full list.

Turbopack has no built-in loader for `i18n-works.config.js`, so the plugin loads it with Node's own module loader. Node runs the file as it is: it must be plain ES module code, and TypeScript or extensionless sibling imports are not bundled.

## Cold builds and watch mode

Because Turbopack's Rust filesystem graph resolves dynamic catalogue imports relative to `.i18n-works/locales/*.json`, commit `.i18n-works/` (or populate it once by calling `translate()` from `i18n-works/cli` or pressing `t` in `npx i18n-works browse`) before the first `next build` if `.i18n-works/` does not exist yet.

During `next dev` (Turbopack), the loaders register `.i18n-works/locales/*.json` and `i18n-works.config.js` via `this.addDependency()`, so edits to catalogues or config trigger automatic reloads.

## Dependencies

It depends on `@i18n-works/compiler`, `@i18n-works/core`, `@i18n-works/runtime`, and [`@i18n-works/unplugin`](../unplugin/README.md). Keep every `@i18n-works/*` package on the same version. They are released together.

## Peer dependencies

| Peer dependency | Version    | Notes                                                                                                      |
| --------------- | ---------- | ---------------------------------------------------------------------------------------------------------- |
| `next`          | `>=15.3.0` | Optional peer. Next.js 15.3 introduced top-level `turbopack` config; Next.js 16 uses Turbopack by default. |

## Related

- [`@i18n-works/framework-next`](../framework-next/README.md) provides the Next.js webpack configuration adapter (`next build --webpack`).
- [`@i18n-works/bundler-parcel`](../bundler-parcel/README.md) provides the plugin for Parcel 2.
- [`@i18n-works/bundler-webpack`](../bundler-webpack/README.md) and [`@i18n-works/bundler-rspack`](../bundler-rspack/README.md) provide the same plugin for webpack and rspack.
- [`@i18n-works/bundler-vite`](../bundler-vite/README.md) provides the same plugin for Vite.
