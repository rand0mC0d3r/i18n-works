---
title: Install in Svelte
description: Set up i18n-works in a Svelte project with Vite. Install the Svelte compiler and its Vite plugin, add i18nWorks() before svelte(), then import t from virtual:i18n-works.
icon: svelte
---

![Four-step Hello World setup for Svelte with i18n-works](../../../../assets/i18n-works/installation/svelte.jpg)

Complete [steps 1 to 3](../) first. This page covers the Svelte part of step 4.

## Install the Svelte adapter, compiler and Vite plugin

Svelte 5.46.4 with `@sveltejs/vite-plugin-svelte` 7.0.0 is the minimum tested combination. Install `@i18n-works/framework-svelte` alongside `svelte` and `@sveltejs/vite-plugin-svelte`; the plugin loads the Svelte adapter automatically when it parses a `.svelte` file, and reports whichever package is missing.

```sh
npm install -D @i18n-works/framework-svelte svelte @sveltejs/vite-plugin-svelte
```

## Add the plugins

Add `i18nWorks()` before `svelte()`:

```ts title="vite.config.ts"
import { svelte } from "@sveltejs/vite-plugin-svelte";
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), svelte()],
});
```

```html title="index.html"
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.js"></script>
</body>
```

```js title="src/main.js"
import { mount } from "svelte";

import App from "./App.svelte";

mount(App, { target: document.getElementById("root") });
```

## Use t() in your components

```svelte title="src/App.svelte"
<script>
  import { t } from "virtual:i18n-works";
</script>

<h1>{t("Save")}</h1>
```

## Values and plurals

Pass values as the second argument. `tt()` chooses the plural form from `count`:

```svelte title="src/Inbox.svelte"
<script>
  import { t, tt } from "virtual:i18n-works";

  let { name, count } = $props();
</script>

<p>{t("Hello {name}", { name })}</p><p>{tt("{count} files", { count })}</p>
```

For more option sets, see [configuration examples](../../../configuration/examples/). To let users switch languages at runtime, see the [runtime locale switcher](../../../guides/runtime-locale-switcher/).

## Example

The [Svelte example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-svelte) in the repository uses this setup. It uses an offline fake provider, so it builds without an API key.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
