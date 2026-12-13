---
title: Install with Vite
description: Set up i18n-works in a Vite project with only i18nWorks() in vite.config.ts. Read keys with loadEnv in i18n-works.config.js, then import t from virtual:i18n-works.
icon: vite
---

![Four-step Hello World setup for Vite with i18n-works](../../../../assets/i18n-works/installation/vite.jpg)

Complete [step 2](../#2-add-your-api-key) first. This page covers the Vite bundler setup without a framework plugin. A [framework guide](../react/) adds its own Vite plugin on top of the same setup, so you only need this page for plain Vite projects.

## Install the package

Vite 4.4 or later is required. Vite 8 is the most tested. If Vite is not installed yet, install it with `i18n-works`:

```sh
npm install -D i18n-works vite
```

## Create the options file

Vite loads `.env.local` for you through `loadEnv`, so the options file can read keys from it. The function form receives `mode`, so `vite build --mode staging` reads `.env.staging` as well:

```js title="i18n-works.config.js"
import { hosted, HostedService } from "i18n-works";
import { loadEnv } from "vite";

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    locales: ["en", "de", "fr"],
    sourceLocale: "en",
    provider: {
      anthropic: hosted(HostedService.Anthropic, env.ANTHROPIC_API_KEY, "claude-haiku-5-5"),
    },
  };
};
```

## Add the plugin

`i18nWorks()` takes no arguments. Options stay in the options file:

```ts title="vite.config.ts"
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks()],
});
```

## Use t() in your code

```ts title="src/main.ts"
import { t, tt } from "virtual:i18n-works";

const name = "Ada";
const count = 3;

const save = document.createElement("button");
save.textContent = t("Save");

const message = document.createElement("p");
message.textContent = `${t("Hello {name}", { name })}. ${tt("{count} files", { count })}`;

document.body.append(save, message);
```

Keep each `t()` call to one string literal. Values go in the second argument, and `tt()` picks the right plural form for each locale. See [Writing strings](../../../how-it-works/writing-strings/) for the full set of helpers.

## Run the dev server and the build

```sh
npx vite          # dev server
npx vite build    # production build into dist/
```

## Build one locale per CI job

Set `I18N_WORKS_LOCALE` to build a single locale into its own folder. Only that locale is translated and compiled. See [CI builds per locale](../../../guides/ci-builds/):

```sh
I18N_WORKS_LOCALE=de npx vite build --outDir dist/de
```

## Example

The [Vite example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/bundler-vite) in the repository uses this setup. It keeps the source text unless you set `OLLAMA_MODEL` to translate with a local Ollama server.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files). For more option sets, see [Configuration examples](../../../configuration/examples/).
