---
title: tt()
description: Examples of using tt() from virtual:i18n-works for automatic count-based pluralization with optional AI provider hints.
icon: list-format
---

`tt()` marks a count template containing `{count}` so AI translation providers generate natural, locale-specific ICU plural branches (zero, singular, few, many, other) without you writing ICU plural syntax by hand. Import it from `virtual:i18n-works`.

## Signature

```ts
import { tt } from "virtual:i18n-works";

function tt(source: string, values?: Record<string, unknown>, hint?: string): string;
```

## Basic count templates

Write a natural English count phrase with `{count}` and pass `{ count }` as the second argument:

```tsx title="src/InboxCounter.tsx"
import { tt } from "virtual:i18n-works";

export function InboxCounter({ count }: { count: number }) {
  return (
    <div>
      <p>{tt("{count} items", { count })}</p>
      <p>{tt("There are {count} unread messages", { count })}</p>
    </div>
  );
}
```

Before an AI translation exists (or in English fallback mode), `tt()` uses [`formatAutoPluralMessage()`](../format-auto-plural-message/) to inflect common English singular, zero, and plural forms automatically (`No items`, `1 item`, `5 items`, `There is 1 unread message`, `There are no unread messages`).

## Adding an AI hint

Pass a string literal as the third argument to guide the translation provider on zero wording, thresholds, or style:

```tsx title="src/ActivityTimestamp.tsx"
import { tt } from "virtual:i18n-works";

export function ActivityTimestamp({ count }: { count: number }) {
  return (
    <time>{tt("{count} seconds ago", { count }, "Use 'Just now' when count is zero; use 'Moments ago' above 5")}</time>
  );
}
```

When a hint is provided, the provider can also rewrite the source-locale (`en`) ICU catalogue entry so the English output follows your hint too.

## Combining `{count}` with other placeholders

Include additional named values alongside `count` in the values object:

```tsx title="src/FolderStatus.tsx"
import { tt } from "virtual:i18n-works";

export function FolderStatus({ count, folder }: { count: number; folder: string }) {
  return <p>{tt("{count} files in {folder}", { count, folder }, "Use 'Empty' wording when count is 0")}</p>;
}
```

## Behaviour and notes

- **Literal source and hint.** Both the template (first argument) and optional hint (third argument) must be string literals to be extracted.
- **Hint affects identity.** Changing the hint changes the message fingerprint so the provider generates an updated translation.
- **Fallback formatting.** When no translated ICU catalogue entry is present, English templates are automatically turned into `{count, plural, =0 {...} one {...} other {...}}` by [`formatAutoPluralMessage()`](../format-auto-plural-message/). Other locales format the plain template until translated.

## Related

- [`t()`](../t/) — plain strings and manual ICU MessageFormat messages
- [`tauto()`](../tauto/) — context-aware messages without count pluralization
- [`formatAutoPluralMessage()`](../format-auto-plural-message/) — the fallback formatter behind `tt()`
- [Phase 0 - Writing strings](../../how-it-works/writing-strings/)
