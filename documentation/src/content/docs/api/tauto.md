---
title: tauto()
description: Examples of using tauto() from virtual:i18n-works for context-aware messages with tone and audience guidance.
icon: pencil
---

`tauto()` marks a message with free-form author context (tone, audience, register, or domain wording) without requiring plural branches. Unlike [`t()`](../t/), the pattern acts as a seed and the provider rewrites the source-locale text as well as every target locale so the guidance applies everywhere. Import it from `virtual:i18n-works`.

## Signature

```ts
import { tauto } from "virtual:i18n-works";

function tauto(source: string, hint: string): string;
function tauto(source: string, values?: Record<string, unknown>, hint?: string): string;
```

## Plain message with a hint

When the message has no placeholders, pass the hint directly as the second argument:

```tsx title="src/WelcomeBanner.tsx"
import { tauto } from "virtual:i18n-works";

export function WelcomeBanner() {
  return (
    <section>
      <h1>{tauto("Hello user!", "Warm, playful greeting for a children's learning app")}</h1>
      <p>{tauto("Your trial ends soon.", "Concise, reassuring tone; avoid sounding urgent")}</p>
    </section>
  );
}
```

## Message with placeholders and a hint

When the message includes ICU placeholders, pass `values` as the second argument and the `hint` as the third argument. Providers preserve all `{placeholders}`:

```tsx title="src/RoyalGreeting.tsx"
import { tauto } from "virtual:i18n-works";

export function RoyalGreeting({ name }: { name: string }) {
  return <p>{tauto("Hello {name}", { name }, "Use formal courtly address suitable for royalty.")}</p>;
}
```

## Using `tauto()` without a hint

If you omit the hint (or pass only `values`), `tauto()` extracts the message just like `t()`:

```ts title="src/status.ts"
import { tauto } from "virtual:i18n-works";

export function savedNotice(file: string): string {
  return tauto("Saved {file}", { file });
}
```

## Behaviour and notes

- **Source locale is rewritten when hinted.** Because the hint shapes tone and phrasing, hinted `tauto()` calls look up their `sourceLocale` catalogue entry instead of emitting the raw seed string verbatim.
- **Placeholders are checked.** Translations must keep the exact same `{placeholder}` names as the seed message; mismatches are rejected by placeholder validation.
- **Overload detection at compile time.** If the second argument is a string literal, the compiler treats it as `hint` with no `values`. At runtime (if a call is left untransformed), `tauto()` likewise ignores a string second argument and formats `source` only when an object is passed.

## Related

- [`t()`](../t/) — standard translation marker without source-locale rewriting
- [`tt()`](../tt/) — count-based auto-plural templates with optional hints
- [Phase 0 - Writing strings](../../how-it-works/writing-strings/)
