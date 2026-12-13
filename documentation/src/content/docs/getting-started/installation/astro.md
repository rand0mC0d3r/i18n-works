---
title: Install in Astro
description: Set up i18n-works in an Astro project. Add i18nWorks() through astro.config, install @astrojs/compiler, and build with astro build instead of vite build.
icon: astro
---

![Four-step Hello World setup for Astro with i18n-works](../../../../assets/i18n-works/installation/astro.jpg)

Complete [steps 1 to 3](../) first. This page covers the Astro part of step 4.

Astro 7.0.0 is the minimum tested version.

## Install the Astro adapter and compiler

Astro 7 does not install the compiler that parses `.astro` files, so install `@i18n-works/framework-astro` and `@astrojs/compiler` yourself (4.0.0 is tested). The plugin loads the Astro adapter automatically when it parses a `.astro` file, and reports whichever package is missing.

```sh
npm install -D @i18n-works/framework-astro @astrojs/compiler
```

## Add the plugin

Astro takes Vite plugins through `astro.config`. You do not need a framework Vite plugin.

```js title="astro.config.mjs"
import { defineConfig } from "astro/config";
import i18nWorks from "i18n-works";

export default defineConfig({
  vite: {
    plugins: [i18nWorks()],
  },
});
```

## Use t() in your pages

```astro title="src/pages/index.astro"
---
import { t } from "virtual:i18n-works";
---

<html lang="en">
  <body>
    <h1>{t("Save")}</h1>
  </body>
</html>
```

Build with `astro build` (or run `astro dev`). Do not run `vite build` on an Astro project, because it cannot find the page entry.

## Values and plurals

Pass values as the second argument. `tt()` chooses the plural form from `count`:

```astro title="src/pages/inbox.astro"
---
import { t, tt } from "virtual:i18n-works";

const name = "Ana";
const count = 3;
---

<p>{t("Hello {name}", { name })}</p>
<p>{tt("{count} files", { count })}</p>
```

For more option sets, see [configuration examples](../../../configuration/examples/). To let users switch languages at runtime, see the [runtime locale switcher](../../../guides/runtime-locale-switcher/).

## Example

The [Astro example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-astro) in the repository uses this setup. It uses an offline fake provider, so it builds without an API key.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
