---
title: unwrapDefault()
description: Examples of using unwrapDefault() from i18n-works/runtime to normalize dynamically imported modules with or without a default export.
icon: puzzle
---

`unwrapDefault()` returns `module.default` when the given object has a `default` property, or returns `module` unchanged otherwise. It is useful when dynamically importing JSON catalogues or ESM/CJS modules whose shape can vary across bundlers and test stubs.

Import it from `i18n-works/runtime` (or `@i18n-works/runtime`).

## Signature

```ts
import { unwrapDefault } from "i18n-works/runtime";

function unwrapDefault(module: object): unknown;
```

## Unwrapping dynamic JSON catalogue imports

Extract the catalogue payload consistently whether a bundler wraps JSON under `default` or returns the object directly:

```ts title="src/load-json.ts"
import { unwrapDefault } from "i18n-works/runtime";

interface CatalogFile {
  locale: string;
  messages: Record<string, string>;
}

export async function readCatalogMessages(loader: () => Promise<object>): Promise<Record<string, string>> {
  const mod = await loader();
  const data = unwrapDefault(mod) as CatalogFile;
  return data.messages;
}
```

## Handling both ESM default exports and plain objects

```ts title="src/unwrap-examples.ts"
import { unwrapDefault } from "i18n-works/runtime";

unwrapDefault({ default: { save: "Save" } });
// { save: "Save" }

unwrapDefault({ save: "Save" });
// { save: "Save" }
```

## Writing custom loaders for `createLocaleLoader()`

If your catalogue files wrap strings in a `{ locale, messages }` envelope (the format stored in `.i18n-works/locales/<locale>.json`), combine `unwrapDefault()` with [`createLocaleLoader()`](../create-locale-loader/):

```ts title="src/envelope-loader.ts"
import { createLocaleLoader, unwrapDefault } from "i18n-works/runtime";

interface LocaleFileEnvelope {
  messages: Record<string, string>;
}

const loadMessages = (importer: () => Promise<object>) => () =>
  importer().then((mod) => (unwrapDefault(mod) as LocaleFileEnvelope).messages);

export const loadCatalog = createLocaleLoader(
  {
    en: loadMessages(() => import("../.i18n-works/locales/en.json")),
    de: loadMessages(() => import("../.i18n-works/locales/de.json")),
  },
  "en",
);
```

## Behaviour and notes

- **Uses the `"default" in module` check.** If `module` has a `default` property (even if inherited), `module.default` is returned; otherwise `module` itself is returned.
- **Self-contained.** `unwrapDefault()` has no external dependencies and is embedded directly into the generated `virtual:i18n-works` module.

## Related

- [`createLocaleLoader()`](../create-locale-loader/) — cached loader that unwraps default exports for plain message maps automatically
