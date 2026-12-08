# @i18n-works/bundler-rollup

The Rollup plugin for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It extracts `t()` strings, translates them with your AI provider, and serves the `virtual:i18n-works` module to Rollup builds.

Use this package when your project builds with Rollup instead of Vite. It reads the same `i18n-works.config.js` as the Vite plugin, so the options do not change.

```sh
npm install -D @i18n-works/bundler-rollup rollup i18n-works @rollup/plugin-node-resolve
```

The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI. Rollup leaves the bare `i18n-works/runtime` import external unless a plugin resolves it, so `@rollup/plugin-node-resolve` is required in the build. A Rollup build does not use Vite.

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

The plugin takes no arguments. Put every option in `i18n-works.config.js` at the project root, as a default export. See [plugin options](https://rand0mc0d3r.github.io/i18n-works/configuration/plugin-options/) for the full list.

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
