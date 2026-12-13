---
title: Install with Rollup
description: Set up i18n-works in a project that builds with Rollup. Add the @i18n-works/bundler-rollup plugin and node-resolve to your build, then import t from virtual:i18n-works.
icon: rollup
---

![Four-step Hello World setup for Rollup with i18n-works](../../../../assets/i18n-works/installation/rollup.jpg)

Complete [step 2](../#2-add-your-api-key) first, which covers the API key. Then follow the steps below. Steps 1 and 3 of the [installation guide](../#1-install-the-package) apply to every bundler, so the options file is the same `i18n-works.config.js`, and you only need the Rollup-specific steps on this page.

## Install the Rollup plugin

Install the plugin, Rollup, the `i18n-works` package and `@rollup/plugin-node-resolve`. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI. Node-resolve is needed because Rollup leaves the bare `i18n-works/runtime` import external unless a plugin resolves it:

```sh
npm install -D @i18n-works/bundler-rollup rollup i18n-works @rollup/plugin-node-resolve
```

## Create the options file

Create `i18n-works.config.js` in the project root, as described in [step 3](../#3-create-the-options-file). The file is bundled with Rollup before it is loaded, so it can import other modules. Run the build with `node --env-file=.env.local` so the keys in `.env.local` reach `process.env`:

```js title="i18n-works.config.js"
import { hosted, HostedService } from "i18n-works";

export default {
  locales: ["en", "de", "fr"],
  sourceLocale: "en",
  provider: hosted(HostedService.Anthropic, process.env.ANTHROPIC_API_KEY, "claude-haiku-5-5"),
};
```

## Add the plugin to the build

Add `i18nWorks()` to the `plugins` list, before other transforms such as TypeScript. It takes no arguments, and the options come from `i18n-works.config.js`:

```js title="rollup.config.mjs"
import i18nWorks from "@i18n-works/bundler-rollup";
import resolve from "@rollup/plugin-node-resolve";

export default {
  input: "src/main.js",
  output: { file: "dist/main.js", format: "es", inlineDynamicImports: true },
  plugins: [i18nWorks(), resolve()],
};
```

Rollup has no working-directory option, so run the build from the project root. The plugin reads `i18n-works.config.js` and the `src/` folder from the current directory, as the Rollup CLI does.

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
    "build": "node --env-file=.env.local node_modules/rollup/dist/bin/rollup -c rollup.config.mjs",
    "build:staging": "node --env-file=.env.staging node_modules/rollup/dist/bin/rollup -c rollup.config.mjs"
  }
}
```

Run the scripts from the project root, because the plugin reads `i18n-works.config.js` and `src/` from the current directory.

## Runtime delivery

To ship every locale and switch in the browser, set `delivery: "runtime"` in `i18n-works.config.js`. Then import `setLocale` from the same virtual module:

```js title="src/main.js"
import { setLocale, t } from "virtual:i18n-works";

document.querySelector("#de").addEventListener("click", () => setLocale("de"));
document.body.textContent = t("Save");
```

See [Runtime locale switcher](../../../guides/runtime-locale-switcher/) for a full switcher.

## One locale per CI job

With the default `delivery: "build"`, each job builds one locale. Set `I18N_WORKS_LOCALE` and change the `file` in `rollup.config.mjs` to a locale-specific path, such as `dist/${process.env.I18N_WORKS_LOCALE}/main.js`. See [CI builds per locale](../../../guides/ci-builds/):

```sh
I18N_WORKS_LOCALE=de node --env-file=.env.local node_modules/rollup/dist/bin/rollup -c rollup.config.mjs
```

## Watch mode

`rollup --watch` rebuilds on file changes, and each rebuild syncs the source files again. Rollup has no hot module replacement, so reload the page after a rebuild. A change to `i18n-works.config.js` reloads the options and rebuilds, so you do not need to restart the watcher. A hand edit to `.i18n-works/locales/<locale>.json` is kept as that locale's translation on the next rebuild:

```sh
node --env-file=.env.local node_modules/rollup/dist/bin/rollup -c rollup.config.mjs --watch
```

## Example

The [Rollup example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-rollup) in the repository uses this setup. It keeps the source text unless you set `OLLAMA_MODEL` to translate with a local Ollama server.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
