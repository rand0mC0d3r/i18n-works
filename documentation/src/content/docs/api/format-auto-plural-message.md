---
title: formatAutoPluralMessage()
description: Examples of using formatAutoPluralMessage() from i18n-works/runtime to format plain {count} templates with automatic English singular, zero, and plural forms.
icon: notes
---

`formatAutoPluralMessage()` turns a plain English `{count}` template into an ICU plural message (`=0`, `one`, `other`) with automatic noun and verb agreement, then formats it with [`formatMessage()`](../format-message/). It is the fallback formatter behind [`tt()`](../tt/).

Import it from `i18n-works/runtime` (or `@i18n-works/runtime`).

## Signature

```ts
import { formatAutoPluralMessage } from "i18n-works/runtime";
import type { MessageValues } from "i18n-works/runtime";

function formatAutoPluralMessage(message: string, locale: string, values: MessageValues): string;
```

## Basic English count templates

```ts title="src/counts.ts"
import { formatAutoPluralMessage } from "i18n-works/runtime";

formatAutoPluralMessage("{count} items", "en", { count: 0 }); // "No items"
formatAutoPluralMessage("{count} items", "en", { count: 1 }); // "1 item"
formatAutoPluralMessage("{count} items", "en", { count: 5 }); // "5 items"
```

## Verb agreement and irregular nouns

Prefixes beginning with `"There "` conjugate common auxiliary verbs (`is`/`are`, `was`/`were`, `has`/`have`, `does`/`do`), and common irregular nouns (`child`/`children`, `person`/`people`, `mouse`/`mice`, `foot`/`feet`, `goose`/`geese`, `man`/`men`, `woman`/`women`, `tooth`/`teeth`) as well as `-ies` / `-es` rules are handled while preserving casing:

```ts title="src/english-agreement.ts"
import { formatAutoPluralMessage } from "i18n-works/runtime";

formatAutoPluralMessage("There are {count} files", "en", { count: 0 }); // "There are no files"
formatAutoPluralMessage("There are {count} files", "en", { count: 1 }); // "There is 1 file"
formatAutoPluralMessage("There are {count} files", "en", { count: 4 }); // "There are 4 files"

formatAutoPluralMessage("There are {count} people", "en", { count: 1 }); // "There is 1 person"
formatAutoPluralMessage("{count} categories", "en", { count: 1 }); // "1 category"
formatAutoPluralMessage("{count} CATEGORY", "en", { count: 2 }); // "2 CATEGORIES"
```

## Non-English locales and non-numeric values

Auto-plural synthesis applies to English locales (`en`, `en-US`, `en-GB`, etc.) when `message` contains `"{count}"` and `values.count` is a `number`. In all other cases it delegates straight to [`formatMessage()`](../format-message/):

```ts title="src/fallback-passthrough.ts"
import { formatAutoPluralMessage } from "i18n-works/runtime";

// Non-English locale: formats the template as-is (expects a translated ICU catalogue entry in production)
formatAutoPluralMessage("{count, plural, one {# Datei} other {# Dateien}}", "de", { count: 2 });
// "2 Dateien"

// Non-numeric count: delegates directly to formatMessage()
formatAutoPluralMessage("{count} items", "en", { count: "many" });
// "many items"
```

## Behaviour and notes

- **Template caching.** Synthesized ICU plural templates are cached in a 500-entry LRU cache keyed by `(locale, message)`, and the compiled ICU formatter is cached by [`formatMessage()`](../format-message/).
- **Already-ICU messages pass through cleanly.** If a translated catalogue entry is already a full ICU plural message (no literal `"{count}"` substring), `formatAutoPluralMessage()` hands it straight to `formatMessage()`.

## Related

- [`tt()`](../tt/) — compile-time marker that pairs AI plural translations with `formatAutoPluralMessage()`
- [`formatMessage()`](../format-message/) — underlying ICU MessageFormat formatter
