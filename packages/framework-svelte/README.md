# @i18n-works/framework-svelte

The Svelte source adapter for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It finds `t()` calls in `.svelte` components, in both the instance and module scripts and in the markup.

Most projects do not need this package, because `i18n-works` installs it and registers it by default. Install it directly only when your own tool extracts messages from Svelte files, and pass `svelteAdapter` to `extractMessages` from `@i18n-works/compiler`. It needs `svelte` 5 or later as a peer dependency.

```sh
npm install @i18n-works/framework-svelte @i18n-works/compiler svelte
```
