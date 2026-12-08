---
title: Install with webpack
description: Set up i18n-works in a project that builds with webpack. Add the @i18n-works/bundler-webpack plugin to your webpack config, then import t from virtual:i18n-works.
---

Get an API key as described in [step 2](../#2-add-your-api-key). Then follow the steps below instead of steps 1, 3 and 4, which assume Vite. The options file is the same `vite-i18n.config.js` for every bundler.

## Install the webpack plugin

Install the plugin, webpack and the `i18n-works` package. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI:

```sh
npm install -D @i18n-works/bundler-webpack webpack i18n-works
```

## Create the options file

Create `vite-i18n.config.js` in the project root, as described in [step 3](../#3-configure-vite). webpack has no loader for this file, so the plugin loads it with Node's own module loader. The file must be plain ES module code, and it can import only installed packages.

```js title="vite-i18n.config.js"
export default {
  locales: ["en", "de"],
  sourceLocale: "en",
};
```

## Add the plugin to the build

Add `i18nWorks()` to the `plugins` list. It takes no arguments:

```js title="webpack.config.mjs"
import { fileURLToPath } from "node:url";

import i18nWorks from "@i18n-works/bundler-webpack";

export default {
  mode: "production",
  entry: "./src/main.js",
  output: { path: fileURLToPath(new URL("./dist", import.meta.url)), filename: "main.js" },
  plugins: [i18nWorks()],
};
```

The plugin takes the webpack `context` as the project root and reads `vite-i18n.config.js` from there. Without a `context`, it uses the current working directory, so set `context` when you run webpack from another folder.

## Use t() in your code

```js title="src/main.js"
import { t } from "virtual:i18n-works";

document.body.textContent = t("Save");
```

## Watch mode

`webpack --watch` rebuilds on file changes, and each rebuild syncs the source files again. Options are loaded once, so restart the watcher after you change `vite-i18n.config.js`.

## Example

The [webpack example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-webpack) in the repository builds a small page with this setup.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
