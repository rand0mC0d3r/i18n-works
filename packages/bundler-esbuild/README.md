# @i18n-works/bundler-esbuild

The esbuild plugin for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It extracts `t()` strings, translates them with your AI provider, and serves the `virtual:i18n-works` module to esbuild builds.

Use this package when your project builds with esbuild instead of Vite. It reads the same `i18n-works.config.js` as the Vite plugin. The file name is the same in both cases, so the options do not change.

```sh
npm install -D @i18n-works/bundler-esbuild esbuild i18n-works
```

The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI. The package also lists Vite as a peer dependency, which npm installs automatically. An esbuild build does not use Vite.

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

The plugin takes no arguments. Put every option in `i18n-works.config.js` at the project root, as a default export. See [plugin options](https://rand0mc0d3r.github.io/i18n-works/configuration/plugin-options/) for the full list.

The config file is bundled with esbuild before it is loaded, so it can import sibling modules. It is loaded once for each plugin instance, when the first build starts. Watch rebuilds reuse the loaded options, so restart the watcher after changing `i18n-works.config.js`.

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
