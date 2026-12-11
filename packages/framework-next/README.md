# @i18n-works/framework-next

The Next.js configuration adapter for [i18n-works](https://github.com/rand0mC0d3r/i18n-works). It adds the webpack integration to `next.config`.

```js
import { withI18nWorks } from "@i18n-works/framework-next";

export default withI18nWorks({
  // Existing Next.js options.
});
```

Next.js Turbopack does not execute webpack plugins. Use the webpack bundler for builds and development:

```sh
next dev --webpack
next build --webpack
```
