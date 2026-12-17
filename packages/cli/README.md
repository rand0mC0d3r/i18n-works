# @i18n-works/cli

The `i18n-works` command-line tools (`browse`, `prune`, `stats` and `translate`) for [i18n-works](https://github.com/rand0mC0d3r/i18n-works).

Most projects do not need to install this package directly. Install [`i18n-works`](https://www.npmjs.com/package/i18n-works), which includes the `i18n-works` binary and the `i18n-works/cli` subpath export.

```sh
npm install @i18n-works/cli
```

## Programmatic API

```ts
import { browse, listLanguages, prune, stats, translate } from "@i18n-works/cli";
```

- `browse` / `listLanguages`: inspect translation coverage, compare locales side by side, and view cost summaries.
- `prune`: remove expired orphaned entries from `.i18n-works/registry.json` and locale catalogues.
- `stats`: compute per-locale coverage and missing/outdated/orphaned counts.
- `translate`: run provider translation on demand (supports `force: true`).

## Dependencies

It depends on `@i18n-works/build`, `@i18n-works/compiler`, and `@i18n-works/core` (no `unplugin` dependency). Keep versions compatible across `@i18n-works/*` in the same project. See the [CLI documentation](https://www.i18n-works.com/maintenance/cli/).
