# @i18n-works/bundler-rspack

The rspack plugin for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It extracts `t()` strings, translates them with your AI provider, and serves the `virtual:i18n-works` module to rspack builds.

Use this package when your project builds with rspack instead of Vite. It reads the same `i18n-works.config.js` as the Vite plugin, so the options do not change.

```sh
npm install -D @i18n-works/bundler-rspack @rspack/core i18n-works
```

The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI. Resolve `i18n-works/runtime` from `node_modules` as usual; rspack needs no extra resolver for it.

```js title="rspack.config.mjs"
import i18nWorks from "@i18n-works/bundler-rspack";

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

Put every option in `i18n-works.config.js` at the project root, as a default export. See [plugin options](https://rand0mc0d3r.github.io/i18n-works/configuration/plugin-options/) for the full list.

rspack has no config loader for this file, so the plugin loads it with Node's own module loader. Node runs the file as it is: it must be plain ES module code, and TypeScript or extensionless sibling imports are not bundled. The file is loaded on the first build, and reloaded when it changes.

## Working directory

The plugin takes the rspack `context` as the project root and reads `i18n-works.config.js` from there. Without a `context`, it uses the current working directory. Set `context` when you run rspack from another folder.

## Watch mode

`rspack --watch` and `rspack serve` rebuild when source files change, and each rebuild syncs the source files again. In watch mode, a change to `i18n-works.config.js` reloads the options and rebuilds, so you do not need to restart the watcher.

## Dependencies

It depends on `@i18n-works/core` and [`@i18n-works/unplugin`](../unplugin/README.md), which holds the bundler-neutral build logic. Keep every `@i18n-works/*` package on the same version. They are released together.

## Peer dependencies

| Peer dependency | Version   | Notes                                       |
| --------------- | --------- | ------------------------------------------- |
| `@rspack/core`  | `>=2.0.0` | The tests run against `@rspack/core` 2.3.7. |

## Related

- [`@i18n-works/bundler-webpack`](../bundler-webpack/README.md) provides the same plugin for webpack.
- [`@i18n-works/bundler-rollup`](../bundler-rollup/README.md) and [`@i18n-works/bundler-esbuild`](../bundler-esbuild/README.md) provide the same plugin for Rollup and esbuild.
- [`@i18n-works/bundler-vite`](../bundler-vite/README.md) provides the same plugin for Vite.
