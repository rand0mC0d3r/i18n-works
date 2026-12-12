# @i18n-works/framework-astro

The Astro source adapter for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It finds `t()` calls in `.astro` components, in the frontmatter, the markup and the `{}` expressions.

Install this package alongside `i18n-works` (or a bundler plugin) in Astro projects. The plugin loads it automatically when it sees an `.astro` file that imports `virtual:i18n-works`. You can also pass `astroAdapter` directly to `extractMessages` from `@i18n-works/compiler`. It needs `@astrojs/compiler` 2.4 or later as a peer dependency.

```sh
npm install -D @i18n-works/framework-astro @astrojs/compiler
```
