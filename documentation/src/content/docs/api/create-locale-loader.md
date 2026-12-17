---
title: createLocaleLoader()
description: Examples of using createLocaleLoader() and the LocaleLoader type from i18n-works/runtime to lazily load, cache, and prime locale catalogues.
icon: cloud-download
---

`createLocaleLoader()` builds an async, LRU-cached catalogue loader from a map of per-locale dynamic import functions. It falls back to a default locale when an unknown code is requested, unwraps `{ default }` module exports, never caches failed loads, and exposes `.prime(locale, catalog)` to pre-populate the cache.

Import it from `i18n-works/runtime` (or `@i18n-works/runtime`).

## Signature

```ts
import { createLocaleLoader } from "i18n-works/runtime";
import type { LocaleLoader } from "i18n-works/runtime";

type LocaleLoader = () => Promise<Record<string, string> | { default: Record<string, string> }>;

function createLocaleLoader(
  loaders: Record<string, LocaleLoader>,
  fallback?: string, // default: "en"
): ((locale: string) => Promise<Record<string, string>>) & {
  prime: (locale: string, catalog: Record<string, string>) => void;
};
```

## Lazy-loading locale JSON chunks

Pass a table of dynamic imports keyed by locale code. Repeated calls for the same locale share a single cached promise:

```ts title="src/catalog-loader.ts"
import { createLocaleLoader } from "i18n-works/runtime";
import type { LocaleLoader } from "i18n-works/runtime";

const loaders: Record<string, LocaleLoader> = {
  en: () => import("./catalogs/en.json"),
  de: () => import("./catalogs/de.json"),
  fr: () => import("./catalogs/fr.json"),
};

export const loadCatalog = createLocaleLoader(loaders, "en");

const german = await loadCatalog("de"); // fetches de.json once
const germanAgain = await loadCatalog("de"); // served from cache
const fallback = await loadCatalog("ja"); // unknown locale -> loads "en"
```

## Priming the cache from SSR data or push updates

Use `.prime(locale, catalog)` to inject an already-available catalogue (such as server-inlined initial messages or WebSocket/HMR updates) so `loadCatalog(locale)` resolves immediately without triggering a network request:

```ts title="src/hydrate-catalog.ts"
import { createLocaleLoader } from "i18n-works/runtime";

const loadCatalog = createLocaleLoader(
  {
    en: () => fetch("/locales/en.json").then((r) => r.json() as Promise<Record<string, string>>),
    de: () => fetch("/locales/de.json").then((r) => r.json() as Promise<Record<string, string>>),
  },
  "en",
);

// Prime from an inline script or server payload before the first load:
declare const __INITIAL_CATALOG__: Record<string, string>;
loadCatalog.prime("de", __INITIAL_CATALOG__);

const messages = await loadCatalog("de"); // resolves immediately, no fetch()
```

## Retrying after transient network failures

Failed loads are automatically removed from the cache so a subsequent call tries the loader again:

```ts title="src/retry-load.ts"
import { createLocaleLoader } from "i18n-works/runtime";

const loadCatalog = createLocaleLoader({
  en: () => fetch("/locales/en.json").then((r) => r.json() as Promise<Record<string, string>>),
});

try {
  await loadCatalog("en");
} catch {
  // Next call retries the loader instead of replaying the rejected promise
  const catalog = await loadCatalog("en");
  console.log(Object.keys(catalog).length);
}
```

## Behaviour and notes

- **Missing fallback rejects.** If neither the requested `locale` nor `fallback` exists as an own property of `loaders`, the returned function rejects with `Error('No catalogue loader for locale "<selected>"')`.
- **Automatic default-export unwrapping.** Loaders can return either `{ default: { ... } }` (standard ESM JSON import) or a plain `{ ... }` object.
- **LRU cache bound.** The internal cache keeps up to 500 entries and promotes accessed entries on cache hits.
- **Race-safe priming.** If an older in-flight load fails after `.prime(locale, catalog)` has already stored a fresher catalogue, the primed entry stays in the cache.

## Related

- [`unwrapDefault()`](../unwrap-default/) — unwrap `{ default }` module exports standalone
- [`resolveLocale()`](../resolve-locale/) — pick a supported locale code before loading its catalogue
- [`setLocale()`](../set-locale/) — built-in runtime switcher powered by `createLocaleLoader()`
