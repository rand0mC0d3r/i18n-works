# @i18n-works/framework-vue

The Vue 3 source adapter for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It finds `t()` calls in `.vue` single-file components, in both `<script>` and `<script setup>` and in the template, including `{{ }}` interpolations, directive expressions and `v-on` handlers.

Install this package alongside `i18n-works` (or a bundler plugin) in Vue projects. The plugin loads it automatically when it sees a `.vue` file that imports `virtual:i18n-works`. You can also pass `vueAdapter` directly to `extractMessages` from `@i18n-works/compiler`. It needs `vue` 3 or later as a peer dependency. The adapter was tested with `vue` 3.5.47.

```sh
npm install -D @i18n-works/framework-vue vue
```

```js
import { extractMessages } from "@i18n-works/compiler";
import { vueAdapter } from "@i18n-works/framework-vue";

const messages = extractMessages(source, "Button.vue", undefined, [vueAdapter]);
```

## Limits

- Template expressions are read from the raw attribute text, not the decoded value. An HTML entity inside a `t()` string is kept as written: `t('Tom &amp; Jerry')` has the message `Tom &amp; Jerry`. Write the character itself instead. An entity in place of a quote, such as `&quot;`, fails with a parse error.
- A translation that contains `"`, `'` or `&` is escaped when it lands in a quoted attribute, such as `:title="t('Save')"`, so the output still compiles.
