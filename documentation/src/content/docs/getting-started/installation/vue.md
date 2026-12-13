---
title: Install in Vue
description: Set up i18n-works in a Vue 3 project with Vite. Install the Vue Vite plugin, add i18nWorks() before vue(), then import t from virtual:i18n-works in your single-file components.
icon: vue
---

![Four-step Hello World setup for Vue with i18n-works](../../../../assets/i18n-works/installation/vue.jpg)

Complete [steps 1 to 3](../) first. This page covers the Vue part of step 4.

## Install the Vue adapter and Vite plugin

Vue 3.5.47 with `@vitejs/plugin-vue` 6.1.1 is the tested combination. Install `@i18n-works/framework-vue` alongside `vue` and `@vitejs/plugin-vue`; the plugin loads the Vue adapter automatically when it parses a `.vue` file.

```sh
npm install -D @i18n-works/framework-vue vue @vitejs/plugin-vue
```

## Add the plugins

Add `i18nWorks()` before `vue()`:

```ts title="vite.config.ts"
import vue from "@vitejs/plugin-vue";
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), vue()],
});
```

```html title="index.html"
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.js"></script>
</body>
```

```js title="src/main.js"
import { createApp } from "vue";

import App from "./App.vue";

createApp(App).mount("#root");
```

## Use t() in your components

`t()` works in `<script setup>`, in a plain `<script>`, and in the template, including `{{ }}` interpolations, directive values such as `:title`, and `@` handlers:

```vue title="src/App.vue"
<script setup>
import { t } from "virtual:i18n-works";
</script>

<template>
  <h1>{{ t("Save") }}</h1>
  <p :title="t('Save the current document')">{{ t("Hello {name}", { name: "Ada" }) }}</p>
</template>
```

## Values and plurals

Pass values as the second argument. `tt()` chooses the plural form from `count`:

```vue title="src/Inbox.vue"
<script setup>
import { t, tt } from "virtual:i18n-works";

defineProps({ name: String, count: Number });
</script>

<template>
  <p>{{ t("Hello {name}", { name }) }}</p>
  <p>{{ tt("{count} files", { count }) }}</p>
</template>
```

## Reactivity and runtime switching

Build delivery bakes the locale into each bundle, so there is nothing to subscribe to. With runtime delivery, `t()` reads the current locale when it renders. A component then updates after `setLocale()` only if it reads a reactive value that changes. The [Vue example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-vue) binds `getVersion()` in its template and calls `subscribe()` to update the ref. For the full pattern, see the [runtime locale switcher](../../../guides/runtime-locale-switcher/).

For more option sets, see [configuration examples](../../../configuration/examples/).

## Limits

- Template expressions are read from the raw attribute text, not the decoded value. An HTML entity inside a `t()` string is kept as written, so `t('Tom &amp; Jerry')` has the message `Tom &amp; Jerry`. Write the character itself instead. An entity in place of a quote, such as `&quot;`, fails with a parse error. See the [adapter notes](https://github.com/rand0mC0d3r/i18n-works/blob/main/packages/framework-vue/README.md).
- A translation that contains `"`, `'` or `&` is escaped when it lands in a quoted attribute, such as `:title="t('Save')"`, so the output still compiles.

## Example

The [Vue example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-vue) in the repository uses this setup. It uses an offline fake provider, so it builds without an API key. It has `build:de` and `build:runtime` scripts.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
