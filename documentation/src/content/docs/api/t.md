---
title: t()
description: Examples of using t() from virtual:i18n-works to mark strings and ICU messages for build-time extraction and translation.
icon: translate
---

`t()` marks a user-facing string literal for extraction and translation. Import it from `virtual:i18n-works` so the compiler recognises the call and replaces it with either the compiled string (`delivery: "build"`) or a runtime catalogue lookup (`delivery: "runtime"`).

## Signature

```ts
import { t } from "virtual:i18n-works";

function t(source: string, values?: Record<string, unknown>): string;
```

## Plain strings

Pass a string literal directly. Wrap every user-facing piece of text, including element attributes such as `title`, `alt`, or `aria-label`:

```tsx title="src/SaveButton.tsx"
import { t } from "virtual:i18n-works";

export function SaveButton({ onSave }: { onSave: () => void }) {
  return (
    <button type="button" title={t("Save the current document")} onClick={onSave}>
      {t("Save")}
    </button>
  );
}
```

## Interpolation with placeholders

Pass an object as the second argument to fill in named placeholders using [ICU MessageFormat](https://unicode-org.github.io/icu/userguide/format_parse/messages/):

```tsx title="src/Greeting.tsx"
import { t } from "virtual:i18n-works";

export function Greeting({ name, unread }: { name: string; unread: number }) {
  return (
    <header>
      <h1>{t("Welcome back, {name}", { name })}</h1>
      <p>{t("You have {unread, number} unread messages", { unread })}</p>
    </header>
  );
}
```

## ICU plurals, select, and currency

Full ICU syntax is validated at build time and formatted with the active locale at runtime:

```tsx title="src/OrderSummary.tsx"
import { t } from "virtual:i18n-works";

export function OrderSummary({
  count,
  price,
  status,
}: {
  count: number;
  price: number;
  status: "paid" | "pending" | "refunded";
}) {
  return (
    <section>
      <p>{t("{count, plural, one {# item in cart} other {# items in cart}}", { count })}</p>
      <p>{t("Total: {price, number, currency}", { price })}</p>
      <p>{t("Order total in euro: {price, number, EUR}", { price })}</p>
      <p>
        {t("{status, select, paid {Paid} pending {Awaiting payment} refunded {Refunded} other {Unknown}}", { status })}
      </p>
    </section>
  );
}
```

:::tip
For simple count phrases where you do not want to hand-write ICU plural branches, see [`tt()`](../tt/). For mapping a variable to separate `t()` calls, see [`tpick()`](../tpick/).
:::

## Aliasing the import

The compiler tracks the local binding imported from `virtual:i18n-works`, so renaming the import works while unrelated `t()` functions from other libraries are left untouched:

```ts title="src/labels.ts"
import { t as translate } from "virtual:i18n-works";

export function pageTitle(): string {
  return translate("Account settings");
}
```

## Behaviour and notes

- **String literals only.** Only calls whose first argument is a string literal containing at least one ASCII letter are extracted. Variables, template literals, and spread `values` arguments are skipped by the extractor; at runtime `t(source, values)` formats `source` with `values` (if given) or returns `source` unchanged.
- **Invalid ICU fails the build.** When a `t()` call has a `values` argument, its source string is parsed as ICU MessageFormat during extraction and invalid syntax stops the build with the filename.
- **Module-level calls.** Calling `t()` inside a component or function lets runtime locale switches re-render without a page reload. Calling `t()` at module top level in runtime delivery activates automatic `localStorage` persistence and reloads the page on [`setLocale()`](../set-locale/).

## Related

- [`tt()`](../tt/) — automatic count-based pluralization with optional AI hints
- [`tauto()`](../tauto/) — context-aware messages with tone and audience hints
- [`tpick()`](../tpick/) — choose a translated label by a variable value
- [Phase 0 - Writing strings](../../how-it-works/writing-strings/)
