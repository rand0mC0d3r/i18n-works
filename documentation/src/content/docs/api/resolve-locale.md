---
title: resolveLocale()
description: Examples of using resolveLocale() from i18n-works/runtime to match preferred BCP 47 language tags against supported locales.
icon: approve-check
---

`resolveLocale()` picks the best supported locale for an ordered list of preferred language tags (such as `navigator.languages` or a parsed HTTP `Accept-Language` header). For each candidate in priority order, it prefers an exact case-insensitive match over a base-language match, returning `fallback` when nothing matches.

Import it from `i18n-works/runtime` (or `@i18n-works/runtime`). If you want to match against the current build's configured locales automatically, see [`resolveSupported()`](../resolve-supported/).

## Signature

```ts
import { resolveLocale } from "i18n-works/runtime";

function resolveLocale(
  preferred: string[],
  supported: string[],
  fallback?: string, // default: "en"
): string;
```

## Basic locale matching

```ts title="src/match-locale.ts"
import { resolveLocale } from "i18n-works/runtime";

// Exact match (case-insensitive)
resolveLocale(["pt-br"], ["en", "pt-BR"]); // "pt-BR"

// Exact match beats base-language match for the same candidate
resolveLocale(["en-US"], ["en", "en-US"]); // "en-US"

// Falls back to base language when exact region is not supported
resolveLocale(["ja", "fr-CA"], ["en", "fr"]); // "fr"

// Returns fallback when no candidate matches
resolveLocale(["zh-Hans"], ["de", "fr"], "de"); // "de"
```

## Parsing an HTTP `Accept-Language` header

Use `resolveLocale()` on the server or in edge middleware to pick a redirect or SSR locale:

```ts title="src/accept-language.ts"
import { resolveLocale } from "i18n-works/runtime";

const SUPPORTED = ["en", "de", "fr", "pt-BR"];

function parseAcceptLanguage(header: string): string[] {
  return header
    .split(",")
    .map((part) => {
      const [tag, qPart] = part.trim().split(";q=");
      const quality = qPart ? Number.parseFloat(qPart) : 1;
      return { quality: Number.isNaN(quality) ? 0 : quality, tag: tag.trim() };
    })
    .filter((entry) => entry.tag.length > 0 && entry.quality > 0)
    .toSorted((a, b) => b.quality - a.quality)
    .map((entry) => entry.tag);
}

export function pickRequestLocale(acceptLanguage: string | null): string {
  if (!acceptLanguage) return "en";
  return resolveLocale(parseAcceptLanguage(acceptLanguage), SUPPORTED, "en");
}
```

## Combining with `createLocaleLoader()`

```ts title="src/custom-runtime.ts"
import { createLocaleLoader, resolveLocale } from "i18n-works/runtime";

const supported = ["en", "de", "fr"];
const loadCatalog = createLocaleLoader(
  {
    en: () => import("./catalogs/en.json"),
    de: () => import("./catalogs/de.json"),
    fr: () => import("./catalogs/fr.json"),
  },
  "en",
);

export async function loadPreferredCatalog(): Promise<{ locale: string; messages: Record<string, string> }> {
  const locale = resolveLocale([...navigator.languages], supported, "en");
  const messages = await loadCatalog(locale);
  return { locale, messages };
}
```

## Behaviour and notes

- **Priority follows `preferred`.** Each entry in `preferred` is checked in order. The first candidate that has an exact match or a base-language match (`split("-")[0]`) wins.
- **Preserves canonical casing from `supported`.** The returned string always comes from `supported` (or `fallback`), so `"pt-br"` resolves to `"pt-BR"`.

## Related

- [`resolveSupported()`](../resolve-supported/) — shorthand from `virtual:i18n-works` pre-bound to the build's `locales` and `sourceLocale`
- [`createLocaleLoader()`](../create-locale-loader/) — load and cache the catalogue for the resolved locale
