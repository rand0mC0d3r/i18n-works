---
title: Phase 0 - Writing strings
description: How to mark user-facing strings with t(), tt(), tauto() and tpick(), and what the compiler accepts.
icon: pencil
---

![Four string translation helpers in i18n-works: t(), tt(), tauto(), and tpick()](../../../assets/i18n-works/writing-strings.jpg)

## The source you write

```tsx
// src/Doc.tsx
import { t } from "virtual:i18n-works";

export function Doc({ count }: { count: number }) {
  return (
    <section>
      <button title={t("Save the current document")}>{t("Save")}</button>
      <p>
        {t("You have")} {count} {count === 1 ? t("document") : t("documents")}
      </p>
    </section>
  );
}
```

Each `t()` call takes one string literal. Keep variables outside the call and let the surrounding JSX combine the pieces. To fill in values, pass an object as the second argument and write the message in [ICU MessageFormat](https://unicode-org.github.io/icu/userguide/format_parse/messages/):

```tsx
<span>{t("{count, plural, one {# document selected} other {# documents selected}}", { count })}</span>
<span>{t("Hello {name}", { name: user.name })}</span>
```

### Count templates with `tt()`

For count templates where the target language should choose natural singular, zero and plural wording automatically, use `tt()`:

```tsx
<span>{tt("{count} items", { count })}</span>
```

An optional third argument adds free-form guidance for the AI provider:

```tsx
<span>{tt("{count} seconds ago", { count }, "Use 'Now' when count is zero; use 'Later' above five")}</span>
```

The hint is kept with the message and sent to LLM translation providers as extra context. It does not alter the runtime fallback formatter directly; providers use it to generate richer, locale-specific ICU branches. Hinted `tt()` messages can also receive a source-locale ICU catalogue entry, while other source text remains unchanged.

AI providers convert `tt()` sources into ICU plural messages for each target locale. For example, English fallback output is `No items`, `1 item` or `5 items`, while another language receives its own locale-specific categories and wording. The source text is shown as a simple count fallback when no provider or translation is available yet.

### Context-aware messages with `tauto()`

For a plain message that needs author context but no count wording, use `tauto()`. It takes the same arguments as `tt()`: the English pattern, optional values and an optional hint. Unlike `tt()`, it does not require a plural branch, so a translation such as `Hallo {name}, Euer Hoheit` is kept as written:

```tsx
<span>{tauto("Hello {name}", { name: user.name }, "Be very formal. This is for royalties.")}</span>
```

When the message has no values, the hint can be passed as the second argument: `tauto("Hello", "Be very formal")`.

The hint is sent to the provider as free-form context for tone and audience and must not change placeholders. The pattern is only a seed: the source-locale (English) text is rewritten by the provider with the hint applied, so the English output follows the hint too.

### Placeholders and validation

Plurals, `select` and simple `{name}` placeholders all work. Messages are checked at build time, so an invalid ICU string fails the build and names the file. At runtime the values are formatted for the active locale with [`intl-messageformat`](https://formatjs.io/docs/intl-messageformat/). That library is bundled only when a build uses values with `delivery: "build"`, but `delivery: "runtime"` always includes it, since the shared runtime module formats values. A missing value is logged and the message is shown unformatted.

AI translations are checked for placeholders too. A translation that drops or adds a `{name}` is rejected, and the message shows the source text until the next build gets a correct translation:

| Source                      | AI translation (German)          | Result                                              |
| --------------------------- | -------------------------------- | --------------------------------------------------- |
| `Welcome back, {username}!` | `Willkommen zurück!`             | Rejected: `missing {username}`                      |
| `Welcome back, {username}!` | `Willkommen zurück, {username}!` | Accepted                                            |
| `Welcome back, {username}!` | `Willkommen zurück, {user}!`     | Rejected: `missing {username}`, `unexpected {user}` |

See [Translation checks](../../configuration/plugin-options/#translation-checks) for the other checks.

## Marking strings

Wrap each literal in `t()`, imported from the virtual module:

```tsx
import { t } from "virtual:i18n-works";

export function Items() {
  const items = [{ label: t("Shared with your team") }, { label: "Private" }];
  return (
    <ul>
      {items.map((i) => (
        <li key={i.label}>{i.label}</li>
      ))}
    </ul>
  );
}
```

Only `"Shared with your team"` is translated. `"Private"` is not wrapped in `t()` and stays English.

`t()` is recognised only when it is imported from `virtual:i18n-works`, so calls to other libraries' `t()` functions are left alone. A call is extracted when its first argument is a string literal, with an optional second argument of values. Variables, template literals and spread values are not translated, and at runtime `t(source, values)` formats its source with the values and otherwise returns it unchanged.

:::note
In runtime delivery, the lookup runs when the expression is evaluated. A `t()` call at module level runs at import time, so it needs the [module-level translations](../../guides/delivery-modes/#module-level-translations) setup to follow the locale.
:::

## Keeping copy untranslated

Only `t()` calls are extracted. Anything not wrapped in `t()` stays in the source language, including JSX text, attributes and `translate="no"` elements.
