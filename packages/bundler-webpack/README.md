# @i18n-works/bundler-webpack

The webpack plugin for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It extracts `t()` strings, translates them with your AI provider, and serves the `virtual:i18n-works` module to webpack builds.

Most projects install [`i18n-works`](https://www.npmjs.com/package/i18n-works) and import from `i18n-works/webpack` instead, which also includes provider helpers, `i18n-works/client` types, and the `i18n-works` CLI without pulling in Vite. Install `@i18n-works/bundler-webpack` directly only when you want the standalone webpack plugin:

```sh
npm install -D @i18n-works/bundler-webpack webpack
```

`@i18n-works/unplugin` resolves `@i18n-works/runtime` automatically, so standalone installs do not require `i18n-works` or Vite.

```js title="webpack.config.mjs"
import i18nWorks from "@i18n-works/bundler-webpack";

export default {
  entry: "./src/main.js",
  output: { path: new URL("./dist", import.meta.url).pathname, filename: "main.js" },
  plugins: [i18nWorks()],
};
```

Then import `t` in your source, exactly as with the Vite plugin:

```js
import { t } from "virtual:i18n-works";

console.log(t("Save"));
```

The plugin takes no arguments. Passing options throws an error that points to `i18n-works.config.js`.

## Options

Put every option in `i18n-works.config.js` at the project root, as a default export. See [plugin options](https://www.i18n-works.com/configuration/plugin-options/) for the full list.

webpack has no config loader for this file, so the plugin loads it with Node's own module loader. Node runs the file as it is: it must be plain ES module code, and TypeScript or extensionless sibling imports are not bundled. The file is loaded on the first build, and reloaded when it changes.

## Working directory

The plugin takes the webpack `context` as the project root and reads `i18n-works.config.js` from there. Without a `context`, it uses the current working directory. Set `context` when you run webpack from another folder.

## Watch mode

`webpack --watch` and `webpack serve` rebuild when source files change, and each rebuild syncs the source files again. In watch mode, a change to `i18n-works.config.js` reloads the options and rebuilds, so you do not need to restart the watcher.

## Dependencies

It depends on `@i18n-works/core` and [`@i18n-works/unplugin`](../unplugin/README.md), which holds the bundler-neutral build logic. Keep every `@i18n-works/*` package on the same version. They are released together.

## Peer dependencies

| Peer dependency | Version    | Notes                                                                                                                  |
| --------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| `webpack`       | `>=5.61.0` | The tests run against webpack 5.113.0. Earlier 5.x releases hash modules with MD4, which Node 17+ (OpenSSL 3) rejects. |

## Related

- [`@i18n-works/bundler-rspack`](../bundler-rspack/README.md) provides the same plugin for rspack.
- [`@i18n-works/bundler-rollup`](../bundler-rollup/README.md) and [`@i18n-works/bundler-esbuild`](../bundler-esbuild/README.md) provide the same plugin for Rollup and esbuild.
- [`@i18n-works/bundler-vite`](../bundler-vite/README.md) provides the same plugin for Vite.
