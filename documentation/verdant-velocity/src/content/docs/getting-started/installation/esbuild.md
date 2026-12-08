---
title: Install with esbuild
description: Set up i18n-works in a project that builds with esbuild. Add the @i18n-works/bundler-esbuild plugin to your build, then import t from virtual:i18n-works.
---

Get an API key as described in [step 2](../#2-add-your-api-key). Then follow the steps below instead of steps 1, 3 and 4, which assume Vite. The options file is the same `vite-i18n.config.js` for both bundlers.

## Install the esbuild plugin

Install the plugin, esbuild, and the `i18n-works` package. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI:

```sh
npm install -D @i18n-works/bundler-esbuild esbuild i18n-works
```

## Create the options file

Create `vite-i18n.config.js` in the project root, as described in [step 3](../#3-configure-vite). The file is bundled with esbuild before it is loaded, so it can import other modules.

```js title="vite-i18n.config.js"
export default {
  locales: ["en", "de"],
  sourceLocale: "en",
};
```

## Add the plugin to the build

Add `i18nWorks()` to the `plugins` list. It takes no arguments:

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

## Use t() in your code

```ts title="src/main.ts"
import { t } from "virtual:i18n-works";

document.body.textContent = t("Save");
```

## Watch mode

`esbuild.context()` and the `watch` option rebuild on file changes. esbuild has no hot module replacement, so reload the page after a rebuild. Options are loaded once, so restart the watcher after you change `vite-i18n.config.js`.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
