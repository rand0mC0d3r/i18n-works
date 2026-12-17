---
title: tpick()
description: Examples of using tpick() from i18n-works/runtime to select a translated message based on a runtime variable value.
icon: code-branch
---

`tpick()` selects the entry from an `options` map whose key matches the value of a single-property `variable` object. It is concise shorthand for choosing between separate [`t()`](../t/) calls (such as roles, statuses, or step numbers) without writing an ICU `select` block by hand.

Import `tpick` from `i18n-works/runtime` (or `i18n-works/runtime`) in client code so build-time plugin code stays out of browser bundles.

## Signature

```ts
import { tpick } from "i18n-works/runtime";

function tpick(
  variable: Record<string, number | string>,
  options: Record<string, string>,
  fallback?: string, // default: "other"
): string;
```

## Picking a translated label by status or role

Wrap each option value in [`t()`](../t/) so the compiler extracts and translates every branch individually:

```tsx title="src/RoleBadge.tsx"
import { tpick } from "i18n-works/runtime";
import { t } from "virtual:i18n-works";

export function RoleBadge({ role }: { role: string }) {
  const label = tpick(
    { role },
    {
      admin: t("Administrator"),
      editor: t("Editor"),
      viewer: t("Viewer"),
      other: t("Member"),
    },
  );

  return <span className="badge">{label}</span>;
}
```

## Using a custom fallback key

Pass a third argument to choose which key is used when the variable does not match any entry in `options`:

```tsx title="src/ConnectionStatus.tsx"
import { tpick } from "i18n-works/runtime";
import { t } from "virtual:i18n-works";

export function ConnectionStatus({ state }: { state: string }) {
  return (
    <span>
      {tpick(
        { state },
        {
          online: t("Online"),
          offline: t("Offline"),
          reconnecting: t("Reconnecting…"),
        },
        "offline",
      )}
    </span>
  );
}
```

## Matching numeric values

Numeric values are converted to strings before lookup:

```ts title="src/priority.ts"
import { tpick } from "i18n-works/runtime";
import { t } from "virtual:i18n-works";

export function priorityLabel(level: number): string {
  return tpick(
    { level },
    {
      "1": t("Low"),
      "2": t("Medium"),
      "3": t("High"),
      other: t("Normal"),
    },
  );
}
```

## Behaviour and notes

- **Fallback chain.** If `options` has an own property matching the variable's value, that string is returned. Otherwise, if `options` has an own property matching `fallback` (default `"other"`), that string is returned. If neither exists, `tpick()` returns `"Unknown"`.
- **Prototype-safe lookup.** Lookups use `Object.hasOwn()`, so inherited property names such as `"toString"` or `"constructor"` never match `Object.prototype` methods.
- **Single-key variable object.** `tpick()` reads the first own key from `variable` (`Object.keys(variable)[0]`). Passing an empty object `{}` resolves to the fallback entry.
- **Browser-safe import paths.** `tpick` is exported from `i18n-works/runtime`, `i18n-works/runtime`, `@i18n-works/runtime`, and the root `i18n-works` package. Prefer `i18n-works/runtime` in application code.

## Related

- [`t()`](../t/) — mark each option string for extraction and translation
- [Phase 0 - Writing strings](../../how-it-works/writing-strings/)
