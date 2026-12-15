# @i18n-works/framework-next

The Next.js configuration adapter for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It adds the webpack integration to `next.config`.

```js
import { withI18nWorks } from "@i18n-works/framework-next";

export default withI18nWorks({
  // Existing Next.js options.
});
```

Next.js Turbopack does not execute webpack plugins. For Turbopack builds (Next.js 15.3+ and 16), use [`@i18n-works/bundler-turbopack`](https://www.npmjs.com/package/@i18n-works/bundler-turbopack) instead. To use this webpack adapter, pass `--webpack`:

```sh
next dev --webpack
next build --webpack
```
