# @i18n-works/framework-svelte

The Svelte source adapter for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It finds `t()` calls in `.svelte` components, in both the instance and module scripts and in the markup.

Install this package alongside `i18n-works` (or a bundler plugin) in Svelte projects. The plugin loads it automatically when it sees a `.svelte` file that imports `virtual:i18n-works`. You can also pass `svelteAdapter` directly to `extractMessages` from `@i18n-works/compiler`. It needs `svelte` 5 or later as a peer dependency.

```sh
npm install -D @i18n-works/framework-svelte svelte
```
