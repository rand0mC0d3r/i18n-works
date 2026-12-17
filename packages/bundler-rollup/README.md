# @i18n-works/bundler-rollup

The Rollup plugin for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It extracts `t()` strings, translates them with your AI provider, and serves the `virtual:i18n-works` module to Rollup builds.

Most projects install [`i18n-works`](https://www.npmjs.com/package/i18n-works) and import from `i18n-works/rollup` instead, which also includes provider helpers, `i18n-works/client` types, and the `i18n-works` CLI without pulling in Vite. Install `@i18n-works/bundler-rollup` directly only when you want the standalone Rollup plugin:

```sh
npm install -D @i18n-works/bundler-rollup rollup @rollup/plugin-node-resolve
```

`@i18n-works/unplugin` resolves `@i18n-works/runtime` automatically; `@rollup/plugin-node-resolve` resolves `@i18n-works/runtime`'s formatter dependency in Rollup. Standalone installs do not require `i18n-works` or Vite.

```js title="rollup.config.mjs"
import i18nWorks from "@i18n-works/bundler-rollup";
import { nodeResolve } from "@rollup/plugin-node-resolve";

export default {
  input: "src/main.ts",
  output: { file: "dist/main.js", format: "es" },
  plugins: [i18nWorks(), nodeResolve()],
};
```

Put `i18nWorks()` before other transforms, such as TypeScript. Rollup ignores the `enforce` option, so list the plugin first.

Then import `t` in your source, exactly as with the Vite plugin:

```ts
import { t } from "virtual:i18n-works";

console.log(t("Save"));
```

## Options

The plugin takes no arguments. Put every option in `i18n-works.config.js` at the project root, as a default export. See [plugin options](https://www.i18n-works.com/configuration/plugin-options/) for the full list.

The config file is bundled with Rollup before it is loaded, so it can import sibling modules. It is loaded when the first build starts, and reloaded when it changes.

## Working directory

Rollup has no working-directory option. The plugin reads `i18n-works.config.js` and scans the `src/` folder from the current working directory, so run the build from the project root.

## Watch mode

`rollup --watch` rebuilds on file changes, and each rebuild syncs the source files again. Rollup has no hot module replacement, so reload the page after a rebuild. In watch mode, a change to `i18n-works.config.js` reloads the options and rebuilds, so you do not need to restart the watcher.

## Dependencies

It depends on `@i18n-works/core` and [`@i18n-works/unplugin`](../unplugin/README.md), which holds the bundler-neutral build logic. Keep every `@i18n-works/*` package on the same version. They are released together.

## Peer dependencies

| Peer dependency | Version   | Notes                              |
| --------------- | --------- | ---------------------------------- |
| `rollup`        | `>=4.0.0` | The tests run against Rollup 4.70. |

## Related

- [`@i18n-works/bundler-esbuild`](../bundler-esbuild/README.md) provides the same plugin for esbuild.
- [`@i18n-works/bundler-vite`](../bundler-vite/README.md) provides the same plugin for Vite.
