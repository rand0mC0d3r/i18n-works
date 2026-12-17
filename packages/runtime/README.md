# @i18n-works/runtime

Browser-safe locale loading, ICU MessageFormat formatting and message lookup helpers for [i18n-works](https://github.com/rand0mC0d3r/i18n-works).

Most projects do not need to install this package directly. Install [`i18n-works`](https://www.npmjs.com/package/i18n-works) and import browser helpers from `i18n-works/runtime`.

```sh
npm install @i18n-works/runtime
```

## Exports

```ts
import {
  createLocaleLoader,
  formatAutoPluralMessage,
  formatMessage,
  resolveLocale,
  tpick,
  unwrapDefault,
} from "@i18n-works/runtime";
```

- `tpick`: concise conditional translation selection.
- `formatMessage` / `formatAutoPluralMessage`: ICU MessageFormat and automatic plural formatting.
- `createLocaleLoader` / `resolveLocale` / `unwrapDefault`: on-demand catalogue loading and BCP 47 locale matching.

## TypeScript virtual module types

Add `/// <reference types="@i18n-works/runtime/client" />` in a `.d.ts` file (or `"types": ["@i18n-works/runtime/client"]` in `tsconfig.json`) for `virtual:i18n-works` ambient declarations.

Keep versions compatible across `@i18n-works/*` in the same project. See the [API examples](https://www.i18n-works.com/api/tpick/).
