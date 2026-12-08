# @i18n-works/core

The framework-neutral engine behind [i18n-works](https://github.com/rand0mC0d3r/i18n-works): string extraction, transforms, catalogues, AI translation and the browser runtime.

Most projects do not need this package. Install [`i18n-works`](https://www.npmjs.com/package/i18n-works) instead, which depends on it. Install `@i18n-works/core` directly only to build your own tool on the engine. It needs `rolldown` as a peer dependency.

```sh
npm install @i18n-works/core rolldown
```

Keep the version the same as `i18n-works` in the same project. All `@i18n-works/*` packages are released together.
