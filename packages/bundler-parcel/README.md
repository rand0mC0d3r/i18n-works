# @i18n-works/bundler-parcel

The Parcel 2 plugin for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It extracts `t()` strings, translates them with your AI provider, and serves the `virtual:i18n-works` module to Parcel 2 builds.

Use this package when your project builds with Parcel 2 instead of Vite. It reads the same `i18n-works.config.js` as the Vite plugin, so the options do not change.

```sh
npm install -D @i18n-works/bundler-parcel parcel i18n-works
```

Add `i18n-works` for provider helpers, `i18n-works/client` types, and the `i18n-works` CLI (the resolver locates `@i18n-works/runtime` directly).

Configure `.parcelrc` at your project root so Parcel runs the i18n-works resolver for `virtual:i18n-works` and transforms JavaScript and TypeScript files before its default transformer:

```json title=".parcelrc"
{
  "extends": "@parcel/config-default",
  "resolvers": ["./node_modules/@i18n-works/bundler-parcel/dist/resolver.cjs", "..."],
  "transformers": {
    "*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}": ["./node_modules/@i18n-works/bundler-parcel/dist/transformer.cjs", "..."]
  }
}
```

You can also generate the same `.parcelrc` object programmatically from Node with the default export:

```js
import i18nWorks from "@i18n-works/bundler-parcel";

const parcelrc = i18nWorks().parcelrc(process.cwd());
```

Then import `t` in your source, exactly as with the Vite plugin:

```js
import { t } from "virtual:i18n-works";

console.log(t("Save"));
```

`i18nWorks()` takes no arguments. Passing options throws an error that points to `i18n-works.config.js`.

## Options

Put every option in `i18n-works.config.js` at the project root, as a default export. See [plugin options](https://www.i18n-works.com/configuration/plugin-options/) for the full list.

Parcel 2 has no built-in loader for `i18n-works.config.js`, so the plugin loads it with Node's own module loader. Node runs the file as it is: it must be plain ES module code, and TypeScript or extensionless sibling imports are not bundled. The file is loaded on the first build, and reloaded when it changes.

## Watch mode and cache invalidation

`parcel watch` and `parcel serve` rebuild when source files, `.i18n-works/locales/*.json`, or `i18n-works.config.js` change. Both the resolver and transformer also register `I18N_WORKS_LOCALE` as an environment invalidation key, so switching locales invalidates Parcel's cache automatically.

## Dependencies

It depends on `@i18n-works/compiler`, `@i18n-works/core`, `@i18n-works/runtime`, [`@i18n-works/unplugin`](../unplugin/README.md), `@parcel/plugin`, and `@parcel/source-map`. Keep every `@i18n-works/*` package on the same version. They are released together.

## Peer dependencies

| Peer dependency | Version   | Notes                                                                                                               |
| --------------- | --------- | ------------------------------------------------------------------------------------------------------------------- |
| `@parcel/core`  | `>=2.9.0` | Installed automatically by `parcel`. Parcel 2.9+ is required for relative plugin paths in `.parcelrc`. Tested 2.16. |

## Related

- [`@i18n-works/bundler-turbopack`](../bundler-turbopack/README.md) provides the plugin for Turbopack (Next.js).
- [`@i18n-works/bundler-webpack`](../bundler-webpack/README.md) and [`@i18n-works/bundler-rspack`](../bundler-rspack/README.md) provide the same plugin for webpack and rspack.
- [`@i18n-works/bundler-rollup`](../bundler-rollup/README.md) and [`@i18n-works/bundler-esbuild`](../bundler-esbuild/README.md) provide the same plugin for Rollup and esbuild.
- [`@i18n-works/bundler-vite`](../bundler-vite/README.md) provides the same plugin for Vite.
