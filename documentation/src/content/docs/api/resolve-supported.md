---
title: resolveSupported()
description: Examples of using resolveSupported() from virtual:i18n-works to match user language preferences against the build's supported locales.
icon: magnifier
---

`resolveSupported()` picks the best supported locale from a list of preferred language tags (such as `navigator.languages`), matching against the build's [`locales`](../locales/) and falling back to `sourceLocale`. Import it from `virtual:i18n-works`.

Under the hood, it calls [`resolveLocale(preferred, locales, sourceLocale)`](../resolve-locale/).

## Signature

```ts
import { resolveSupported } from "virtual:i18n-works";

function resolveSupported(preferred: readonly string[]): string;
```

## Matching `navigator.languages` at startup

```ts title="src/bootstrap.ts"
import { resolveSupported, setLocale } from "virtual:i18n-works";

export async function detectInitialLocale(): Promise<void> {
  const best = resolveSupported(navigator.languages);
  await setLocale(best);
}
```

## Combining URL parameter, saved preference, and browser languages

Pass candidates in priority order so an explicit user choice wins over browser defaults while still falling back safely when a tag is unsupported:

```ts title="src/locale-priority.ts"
import { resolveSupported, setLocale } from "virtual:i18n-works";

export async function applyPreferredLocale(): Promise<string> {
  const fromQuery = new URLSearchParams(window.location.search).get("lang");
  const fromStorage = localStorage.getItem("preferred-locale");

  const candidates = [...(fromQuery ? [fromQuery] : []), ...(fromStorage ? [fromStorage] : []), ...navigator.languages];

  const chosen = resolveSupported(candidates);
  await setLocale(chosen);
  return chosen;
}
```

## Normalizing regional tags (e.g. `de-AT` → `de`)

If your build configures `locales: ["en", "de", "fr", "pt-BR"]` with `sourceLocale: "en"`:

```ts
import { resolveSupported } from "virtual:i18n-works";

resolveSupported(["pt-br"]); // "pt-BR" (case-insensitive exact match)
resolveSupported(["de-AT", "en-US"]); // "de" (base-language match on first candidate)
resolveSupported(["ja", "fr-CA"]); // "fr" (skips unsupported "ja", matches "fr")
resolveSupported(["ja", "ko"]); // "en" (falls back to sourceLocale)
```

## Behaviour and notes

- **Exact match beats base-language match.** For each candidate in `preferred`, `resolveSupported()` first looks for a case-insensitive exact match in `locales`, then checks for a matching base language subtag (`candidate.split("-")[0]`).
- **Module-level startup uses this automatically.** When your build has top-level `t()` calls, the generated runtime already calls `resolveSupported(navigator.languages)` when no saved locale exists in `localStorage`.

## Related

- [`resolveLocale()`](../resolve-locale/) — standalone version from `i18n-works/runtime` where you supply `supported` and `fallback`
- [`setLocale()`](../set-locale/) — activate the resolved locale
- [`locales`](../locales/) — the array of supported locales matched against
