---
title: Install with esbuild
description: Set up i18n-works in a project that builds with esbuild. Add the @i18n-works/bundler-esbuild plugin to your build, then import t from virtual:i18n-works.
icon: esbuild
---

![Four-step Hello World setup for esbuild with i18n-works](../../../../assets/i18n-works/installation/esbuild.jpg)

Complete [step 2](../#2-add-your-api-key) first, which covers the API key. Then follow the steps below. Steps 1 and 3 of the [installation guide](../#1-install-the-package) apply to every bundler, so the options file is the same `i18n-works.config.js`, and you only need the esbuild-specific steps on this page.

## Install the esbuild plugin

Install the plugin, esbuild, and the `i18n-works` package. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI:

```sh
npm install -D @i18n-works/bundler-esbuild esbuild i18n-works
```

## Create the options file

Create `i18n-works.config.js` in the project root, as described in [step 3](../#3-create-the-options-file). The file is bundled with esbuild before it is loaded, so it can import other modules. Run the build with `node --env-file=.env.local` so the keys in `.env.local` reach `process.env`:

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

```js title="build.mjs"
import i18nWorks from "@i18n-works/bundler-esbuild";
import * as esbuild from "esbuild";

await esbuild.build({
  entryPoints: ["src/main.js"],
  bundle: true,
  outfile: "dist/main.js",
  format: "esm",
  minify: true,
  plugins: [i18nWorks()],
});
```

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
    "build": "node --env-file=.env.local build.mjs",
    "build:staging": "node --env-file=.env.staging build.mjs"
  }
}
```

Then run `npm run build`. The output is in `dist/`.

## Runtime delivery

To ship every locale and switch in the browser, set `delivery: "runtime"` in `i18n-works.config.js`. Then import `setLocale` from the same virtual module:

```js title="src/main.js"
import { setLocale, t } from "virtual:i18n-works";

document.querySelector("#de").addEventListener("click", () => setLocale("de"));
document.body.textContent = t("Save");
```

See [Runtime locale switcher](../../../guides/runtime-locale-switcher/) for a full switcher.

## One locale per CI job

With the default `delivery: "build"`, each job builds one locale. Set `I18N_WORKS_LOCALE` and write each build to its own folder. See [CI builds per locale](../../../guides/ci-builds/):

```sh
I18N_WORKS_LOCALE=de node --env-file=.env.local build.mjs
```

Change the `outfile` in `build.mjs` to a locale-specific path, such as `dist/${process.env.I18N_WORKS_LOCALE}/main.js`, so each job keeps its output.

## Watch mode

`esbuild.context()` and the `watch` option rebuild on file changes. esbuild has no hot module replacement, so reload the page after a rebuild. A change to `i18n-works.config.js` reloads the options and rebuilds, so you do not need to restart the watcher. A hand edit to `.i18n-works/locales/<locale>.json` is kept as that locale's translation on the next rebuild:

```js title="watch.mjs"
import i18nWorks from "@i18n-works/bundler-esbuild";
import * as esbuild from "esbuild";

const context = await esbuild.context({
  entryPoints: ["src/main.js"],
  bundle: true,
  outfile: "dist/main.js",
  format: "esm",
  plugins: [i18nWorks()],
});

await context.watch();
```

## Example

The [esbuild example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-esbuild) in the repository uses this setup. It keeps the source text unless you set `OLLAMA_MODEL` to translate with a local Ollama server.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
