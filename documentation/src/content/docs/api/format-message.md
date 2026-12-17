---
title: formatMessage()
description: Examples of using formatMessage() and the MessageValues type from i18n-works/runtime to format ICU MessageFormat strings directly.
icon: pen
---

`formatMessage()` formats an [ICU MessageFormat](https://unicode-org.github.io/icu/userguide/format_parse/messages/) string for a given locale and values object. It is the browser-safe formatter used by compiled [`t()`](../t/) calls, and you can call it directly when formatting dynamic or server-supplied ICU strings outside the compiler.

Import it from `i18n-works/runtime` (or `@i18n-works/runtime`).

## Signature

```ts
import { formatMessage } from "i18n-works/runtime";
import type { MessageValues } from "i18n-works/runtime";

function formatMessage(message: string, locale: string, values: MessageValues): string;
```

`MessageValues` is re-exported from [`intl-messageformat`](https://formatjs.io/docs/intl-messageformat/) and represents the record of placeholder values accepted by the formatter.

## Plurals and interpolation

```ts title="src/format-examples.ts"
import { formatMessage } from "i18n-works/runtime";

formatMessage("Hello, {name}!", "en", { name: "Ada" });
// "Hello, Ada!"

formatMessage("{count, plural, one {# file} other {# files}}", "en", { count: 1 });
// "1 file"

formatMessage("{count, plural, one {# Datei} other {# Dateien}}", "de", { count: 3 });
// "3 Dateien"
```

## Currency and percentage number formats

Use `number, currency` to format using a default currency inferred from the locale's region, or pass a 3-letter ISO currency code such as `EUR` or `JPY`:

```ts title="src/pricing.ts"
import { formatMessage } from "i18n-works/runtime";

formatMessage("Price: {price, number, currency}", "en-US", { price: 129.99 });
// "Price: $129.99"

formatMessage("Price: {price, number, currency}", "de-DE", { price: 129.99 });
// "Price: 129,99 €"

formatMessage("Price: {price, number, EUR}", "en", { price: 129.99 });
// "Price: €129.99"

formatMessage("Progress: {ratio, number, percent}", "en", { ratio: 0.75 });
// "Progress: 75%"
```

## Formatting a server-loaded template safely

Wrap `formatMessage()` with the active runtime locale from [`getLocale()`](../get-locale/):

```ts title="src/notifications.ts"
import { formatMessage } from "i18n-works/runtime";
import type { MessageValues } from "i18n-works/runtime";
import { getLocale } from "virtual:i18n-works";

export function formatServerNotice(template: string, values: MessageValues): string {
  return formatMessage(template, getLocale(), values);
}
```

## Behaviour and notes

- **Safe failure fallback.** If `message` is not valid ICU syntax or a required placeholder value is missing, `formatMessage()` logs a warning with `console.warn` and returns `message` unchanged so a broken translation never crashes the UI. Parse failures are cached so they are logged only once per `(locale, message)` pair.
- **Literal HTML tags.** Messages are parsed with `{ ignoreTag: true }`, keeping angle-bracket text literal instead of treating it as rich-text XML tags.
- **Bounded LRU cache.** Up to 500 compiled `IntlMessageFormat` instances are cached in memory and reused across renders.
- **Locale-based default currencies.** Generic `{amount, number, currency}` resolves the currency from `new Intl.Locale(locale).maximize().region` (Eurozone regions → `EUR`, `GB` → `GBP`, `JP` → `JPY`, `CA` → `CAD`, `AU` → `AUD`, `CN` → `CNY`, `IN` → `INR`, otherwise `USD`) rather than depending on the host OS locale.

## Related

- [`formatAutoPluralMessage()`](../format-auto-plural-message/) — English count-template fallback formatter
- [`t()`](../t/) — build-time extracted strings that call `formatMessage()` when values are present
