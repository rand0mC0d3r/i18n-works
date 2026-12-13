---
title: Install with webpack
description: Set up i18n-works in a project that builds with webpack. Add the @i18n-works/bundler-webpack plugin to your webpack config, then import t from virtual:i18n-works.
icon: webpack
---

![Four-step Hello World setup for webpack with i18n-works](../../../../assets/i18n-works/installation/webpack.jpg)

Complete [step 2](../#2-add-your-api-key) first, which covers the API key. Then follow the steps below. Steps 1 and 3 of the [installation guide](../#1-install-the-package) apply to every bundler, so the options file is the same `i18n-works.config.js`, and you only need the webpack-specific steps on this page.

## Install the webpack plugin

Install the plugin, webpack, the webpack CLI and the `i18n-works` package. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI:

```sh
npm install -D @i18n-works/bundler-webpack webpack webpack-cli i18n-works
```

## Create the options file

Create `i18n-works.config.js` in the project root, as described in [step 3](../#3-create-the-options-file). webpack has no loader for this file, so the plugin loads it with Node's own module loader. The file must be plain ES module code, and it can import only installed packages. Run the build with `node --env-file=.env.local` so the keys in `.env.local` reach `process.env`:

```js title="i18n-works.config.js"
import { hosted, HostedService } from "i18n-works";

export default {
  locales: ["en", "de", "fr"],
  sourceLocale: "en",
  provider: hosted(HostedService.Anthropic, process.env.ANTHROPIC_API_KEY, "claude-haiku-5-5"),
};
```

## Add the plugin to the build

Add `i18nWorks()` to the `plugins` list. It takes no arguments, and the options come from `i18n-works.config.js`:

```js title="webpack.config.mjs"
import { fileURLToPath } from "node:url";

import i18nWorks from "@i18n-works/bundler-webpack";

export default {
  mode: "production",
  entry: "./src/main.js",
  output: {
    clean: true,
    filename: "main.js",
    path: fileURLToPath(new URL("./dist", import.meta.url)),
  },
  plugins: [i18nWorks()],
};
```

The plugin takes the webpack `context` as the project root and reads `i18n-works.config.js` from there. Without a `context`, it uses the current working directory, so set `context` when you run webpack from another folder.

## Use t() in your code

```js title="src/main.js"
import { t, tt } from "virtual:i18n-works";

const name = "Ada";
const count = 3;

document.body.textContent = `${t("Save")}: ${t("Hello {name}", { name })}. ${tt("{count} files", { count })}`;
```

Keep each `t()` call to one string literal. See [Writing strings](../../../how-it-works/writing-strings/) for the rest of the helpers.

## Scripts

Add the build to `package.json`, and read `.env.local` for the keys:

```json title="package.json"
{
  "scripts": {
    "build": "node --env-file=.env.local node_modules/webpack-cli/bin/cli.js --config webpack.config.mjs",
    "build:staging": "node --env-file=.env.staging node_modules/webpack-cli/bin/cli.js --config webpack.config.mjs"
  }
}
```

## Runtime delivery

To ship every locale and switch in the browser, set `delivery: "runtime"` in `i18n-works.config.js`. Then import `setLocale` from the same virtual module:

```js title="src/main.js"
import { setLocale, t } from "virtual:i18n-works";

document.querySelector("#de").addEventListener("click", () => setLocale("de"));
document.body.textContent = t("Save");
```

See [Runtime locale switcher](../../../guides/runtime-locale-switcher/) for a full switcher.

## One locale per CI job

With the default `delivery: "build"`, each job builds one locale. Set `I18N_WORKS_LOCALE` and change the `path` in `webpack.config.mjs` to a locale-specific folder, such as `dist/${process.env.I18N_WORKS_LOCALE}`. See [CI builds per locale](../../../guides/ci-builds/):

```sh
I18N_WORKS_LOCALE=de node --env-file=.env.local node_modules/webpack-cli/bin/cli.js --config webpack.config.mjs
```

## Watch mode

`webpack --watch` rebuilds on file changes, and each rebuild syncs the source files again. A change to `i18n-works.config.js` reloads the options and rebuilds, so you do not need to restart the watcher. A hand edit to `.i18n-works/locales/<locale>.json` is kept as that locale's translation on the next rebuild:

```sh
node --env-file=.env.local node_modules/webpack-cli/bin/cli.js --config webpack.config.mjs --watch
```

## Example

The [webpack example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-webpack) in the repository builds a small page with this setup.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
