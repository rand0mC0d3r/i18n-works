---
title: getLocale()
description: Examples of using getLocale() from virtual:i18n-works to read the active locale for UI state, Intl formatting, and document attributes.
icon: information
---

`getLocale()` returns the currently active locale code in the browser runtime. Import it from `virtual:i18n-works`.

## Signature

```ts
import { getLocale } from "virtual:i18n-works";

function getLocale(): string;
```

## Formatting dates, numbers, and lists with the active locale

Pass `getLocale()` into standard `Intl` APIs so dates and numbers stay in sync with your translated text:

```tsx title="src/InvoiceDate.tsx"
import { useSyncExternalStore } from "react";
import { getLocale, getVersion, subscribe, t } from "virtual:i18n-works";

export function InvoiceDate({ issuedAt, amount }: { issuedAt: Date; amount: number }) {
  useSyncExternalStore(subscribe, getVersion, getVersion);
  const locale = getLocale();

  const formattedDate = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(issuedAt);
  const formattedAmount = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "EUR",
  }).format(amount);

  return (
    <dl>
      <dt>{t("Issued")}</dt>
      <dd>{formattedDate}</dd>
      <dt>{t("Amount")}</dt>
      <dd>{formattedAmount}</dd>
    </dl>
  );
}
```

## Syncing `<html lang>` and text direction (`dir`)

Read `getLocale()` on startup and inside a [`subscribe()`](../subscribe/) listener to keep document metadata accurate:

```ts title="src/document-lang.ts"
import { getLocale, subscribe } from "virtual:i18n-works";

const RTL_LANGUAGES = new Set(["ar", "fa", "he", "ur"]);

function updateDocumentLocale(locale: string): void {
  document.documentElement.lang = locale;
  const language = locale.split("-")[0].toLowerCase();
  document.documentElement.dir = RTL_LANGUAGES.has(language) ? "rtl" : "ltr";
}

export function syncDocumentLocale(): () => void {
  updateDocumentLocale(getLocale());
  return subscribe(updateDocumentLocale);
}
```

## Sending the active locale on API requests

```ts title="src/api.ts"
import { getLocale } from "virtual:i18n-works";

export function fetchLocalizedCatalog(endpoint: string): Promise<Response> {
  return fetch(endpoint, {
    headers: {
      "Accept-Language": getLocale(),
    },
  });
}
```

## Behaviour and notes

- **Initial value.** Starts at `sourceLocale` until [`setLocale()`](../set-locale/) completes. When the build has module-level `t()` calls, the runtime resolves and loads the stored or browser-preferred locale via top-level `await` before any importer runs, so `getLocale()` already returns that locale at import time.
- **Re-rendering on change.** Reading `getLocale()` alone does not trigger component re-renders. Pair it with [`subscribe()`](../subscribe/) and [`getVersion()`](../get-version/) so components update when the locale changes.

## Related

- [`setLocale()`](../set-locale/) — change the active locale
- [`subscribe()`](../subscribe/) — react when the active locale changes
- [`getVersion()`](../get-version/) — reactive snapshot counter for framework hooks
- [`locales`](../locales/) — list of supported locale codes
