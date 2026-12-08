# @i18n-works/bundler-bun

The Bun bundler plugin for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It extracts `t()` strings, translates them with your AI provider, and serves the `virtual:i18n-works` module to `Bun.build`.

Use this package when your project builds with Bun's bundler. It reads the same `i18n-works.config.js` as the other bundler plugins, so the options do not change between them.

```sh
bun add -d @i18n-works/bundler-bun i18n-works
```

The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI. A Bun build does not use Vite, so no Vite install is needed.

```ts title="build.ts"
import i18nWorks from "@i18n-works/bundler-bun";

await Bun.build({
  entrypoints: ["src/main.js"],
  outdir: "dist",
  minify: true,
  plugins: [i18nWorks()],
});
```

Then import `t` in your source, exactly as with the other plugins:

```js
import { t } from "virtual:i18n-works";

console.log(t("Save"));
```

## Options

The plugin takes no arguments. Put every option in `i18n-works.config.js` at the project root, as a default export. See [plugin options](https://rand0mc0d3r.github.io/i18n-works/configuration/plugin-options/) for the full list.

Bun loads the config file itself, so it runs as written: TypeScript and extensionless sibling imports are supported by Bun. It is loaded when the first build starts. `Bun.build` has no watch mode, so run the build script with `bun --watch`, which restarts the process on a change and loads the file again.

## Types

The plugin's types refer to Bun's `BunPlugin` type from the `bun` module, which `@types/bun` provides. Bun projects already have it.

## Dependencies

It depends on `@i18n-works/core` and [`@i18n-works/unplugin`](../unplugin/README.md), which holds the bundler-neutral build logic. Keep every `@i18n-works/*` package on the same version. They are released together.

## Requirements

The plugin needs Bun 1.2.22 or later, which is when Bun added the plugin hooks that unplugin uses. It throws a clear error on older versions and when it is loaded outside Bun.

## Related

- [`@i18n-works/bundler-esbuild`](../bundler-esbuild/README.md), [`@i18n-works/bundler-rspack`](../bundler-rspack/README.md) and [`@i18n-works/bundler-vite`](../bundler-vite/README.md) provide the same plugin for other bundlers.
