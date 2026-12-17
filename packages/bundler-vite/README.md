# @i18n-works/bundler-vite

The Vite plugin for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It extracts `t()` strings, translates them with your AI provider, and serves the `virtual:i18n-works` module in dev and build.

Most projects install [`i18n-works`](https://www.npmjs.com/package/i18n-works) instead, which exposes this plugin at `i18n-works/vite` and also ships the `i18n-works` CLI. Install `@i18n-works/bundler-vite` directly only when you want only the standalone Vite plugin.

```sh
npm install -D @i18n-works/bundler-vite vite
```

```ts title="vite.config.ts"
import i18nWorks from "@i18n-works/bundler-vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks()],
});
```

The plugin takes no arguments. Put every option in `i18n-works.config.js` at the project root, as a default export. Passing an object to `i18nWorks()` throws an error that says to move it to the config file.

## Peer dependencies

| Peer dependency | Version   | Notes                      |
| --------------- | --------- | -------------------------- |
| `vite`          | `>=4.4.0` | Vite 8 is the most tested. |

## Dependencies

It depends on `@i18n-works/core` and [`@i18n-works/unplugin`](../unplugin/README.md), which holds the bundler-neutral build logic. Keep every `@i18n-works/*` package on the same version. They are released together.

## Related

- [`@i18n-works/bundler-esbuild`](../bundler-esbuild/README.md) provides the same plugin for esbuild.
- [`i18n-works`](https://www.npmjs.com/package/i18n-works) is the umbrella package with the CLI.
