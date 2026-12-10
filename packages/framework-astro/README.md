# @i18n-works/framework-astro

The Astro source adapter for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It finds `t()` calls in `.astro` components, in the frontmatter, the markup and the `{}` expressions.

Most projects do not need this package, because `i18n-works` installs it and registers it by default. Install it directly only when your own tool extracts messages from Astro files, and pass `astroAdapter` to `extractMessages` from `@i18n-works/compiler`. It needs `@astrojs/compiler` 2.4 or later as a peer dependency.

```sh
npm install @i18n-works/framework-astro @i18n-works/compiler @astrojs/compiler
```
