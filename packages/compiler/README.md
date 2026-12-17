# @i18n-works/compiler

Source parsing, `t()` message extraction, source adapters and source transforms for [i18n-works](https://github.com/rand0mC0d3r/i18n-works).

Most projects do not need to install this package directly. Install [`i18n-works`](https://www.npmjs.com/package/i18n-works) (or the plugin for your bundler) instead.

```sh
npm install @i18n-works/compiler
```

Uses `oxc-parser` directly for parsing JavaScript and TypeScript (no `rolldown` peer dependency required).

## Exports

```ts
import { extractMessages, findAdapter, parseSource, transformSource } from "@i18n-works/compiler";
```

- `extractMessages`: extracts `t()`, `tt()` and `tauto()` calls from JS/TS and optional framework adapters.
- `transformSource`: rewrites `t()` calls for build-time or runtime delivery.
- `parseSource` / `findAdapter`: low-level source parsing and adapter lookup.

Keep the version the same as `i18n-works` in the same project. All `@i18n-works/*` packages are released together. See [Packages](https://www.i18n-works.com/reference/packages/).
