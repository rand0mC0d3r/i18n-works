---
title: Install with Bun
description: Set up i18n-works in a project that builds with Bun.build. Add the @i18n-works/bundler-bun plugin to your build, then import t from virtual:i18n-works.
icon: bun
---

![Four-step Hello World setup for Bun with i18n-works](../../../../assets/i18n-works/installation/bun.jpg)

Complete [step 2](../#2-add-your-api-key) first, which covers the API key. Then follow the steps below. Steps 1 and 3 of the [installation guide](../#1-install-the-package) apply to every bundler, so the options file is the same `i18n-works.config.js`, and you only need the Bun-specific steps on this page.

The plugin needs Bun 1.2.22 or later, because it uses the `bun` host of `unplugin`, which Bun added in that release.

## Install the Bun plugin

Install the plugin and the `i18n-works` package. The `i18n-works` package provides the runtime that `virtual:i18n-works` imports, and the `vite-i18n` CLI. Bun has its own bundler, so there is no separate bundler package to install:

```sh
bun add -d @i18n-works/bundler-bun i18n-works
```

The plugin's types refer to Bun's types, so install `@types/bun` too if your editor cannot find them. Projects created with `bun init` already include it.

## Create the options file

Create `i18n-works.config.js` in the project root, as described in [step 3](../#3-create-the-options-file). Bun loads the file natively, so it can import other modules, and it reads the `.env.local` file for you, so `process.env` already has the keys:

```js title="i18n-works.config.js"
import { hosted, HostedService } from "i18n-works";

export default {
  locales: ["en", "de", "fr"],
  sourceLocale: "en",
  provider: hosted(HostedService.Anthropic, process.env.ANTHROPIC_API_KEY, "claude-haiku-5-5"),
};
```

## Add the plugin to the build

Add `i18nWorks()` to the `plugins` list of `Bun.build`. It takes no arguments, and the options come from `i18n-works.config.js`:

```ts title="build.ts"
import i18nWorks from "@i18n-works/bundler-bun";

const result = await Bun.build({
  entrypoints: ["src/main.js"],
  outdir: "dist",
  format: "esm",
  minify: true,
  plugins: [i18nWorks()],
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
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

Add the build to `package.json`. Bun reads `.env.local` on its own, so the script needs no extra flag:

```json title="package.json"
{
  "scripts": {
    "build": "bun build.ts",
    "build:staging": "bun --env-file=.env.staging build.ts"
  }
}
```

Then run `bun run build`. The output is in `dist/`.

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
I18N_WORKS_LOCALE=de bun build.ts
```

Change the `outdir` in `build.ts` to a locale-specific path, such as `` `dist/${process.env.I18N_WORKS_LOCALE}` ``, so each job keeps its output.

## Watch mode

Bun has no watch option for `Bun.build`, so run the build script with `bun --watch`. It restarts the process when a source file or `i18n-works.config.js` changes, so the options are read again and the build runs again. Reload the page after each build, because Bun has no hot module replacement for this output:

```sh
bun --watch build.ts
```

## Example

The [Bun example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-bun) in the repository uses this setup. It keeps the source text unless you set `OLLAMA_MODEL` to translate with a local Ollama server.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
