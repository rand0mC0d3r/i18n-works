# @i18n-works/bundler-esbuild

The esbuild plugin for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It extracts `t()` strings, translates them with your AI provider, and serves the `virtual:i18n-works` module to esbuild builds.

Most projects install [`i18n-works`](https://www.npmjs.com/package/i18n-works) and import from `i18n-works/esbuild` instead, which also includes provider helpers, `i18n-works/client` types, and the `i18n-works` CLI without pulling in Vite. Install `@i18n-works/bundler-esbuild` directly only when you want the standalone esbuild plugin:

```sh
npm install -D @i18n-works/bundler-esbuild esbuild
```

`@i18n-works/unplugin` resolves `@i18n-works/runtime` automatically, so standalone installs do not require `i18n-works` or Vite.

```js title="build.mjs"
import i18nWorks from "@i18n-works/bundler-esbuild";
import { build } from "esbuild";

await build({
  bundle: true,
  entryPoints: ["src/main.ts"],
  outfile: "dist/main.js",
  plugins: [i18nWorks()],
});
```

Then import `t` in your source, exactly as with the Vite plugin:

```ts
import { t } from "virtual:i18n-works";

console.log(t("Save"));
```

## Options

The plugin takes no arguments. Put every option in `i18n-works.config.js` at the project root, as a default export. See [plugin options](https://www.i18n-works.com/configuration/plugin-options/) for the full list.

The config file is bundled with esbuild before it is loaded, so it can import sibling modules. It is loaded when the first build starts. In watch mode, a change to `i18n-works.config.js` reloads the options and rebuilds, so you do not need to restart the watcher.

## Watch mode

`esbuild.context()` and the `watch` option rebuild on file changes, and each rebuild syncs the source files again. esbuild has no hot module replacement, so the page reloads with your own code after a rebuild.

## Dependencies

It depends on `@i18n-works/core` and [`@i18n-works/unplugin`](../unplugin/README.md), which holds the bundler-neutral build logic. Keep every `@i18n-works/*` package on the same version. They are released together.

## Peer dependencies

| Peer dependency | Version    | Notes                               |
| --------------- | ---------- | ----------------------------------- |
| `esbuild`       | `>=0.17.0` | The tests run against esbuild 0.28. |

## Related

- [`@i18n-works/bundler-vite`](../bundler-vite/README.md) provides the same plugin for Vite.
