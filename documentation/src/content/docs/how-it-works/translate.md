---
title: Phase 2 - Translate
description: How new and changed messages are sent to a provider, where catalogues are stored, and how provider fallback works.
icon: translate
---

![Four-step translation phase: diffing sources, batching to providers, validating placeholders and ICU syntax, and storing locale JSON catalogues](../../../assets/i18n-works/translate.jpg)

Only new or changed messages (source text changed since the last build) are sent to the provider. Results are stored in `.i18n-works/locales/<locale>.json`, next to the source text each translation was made from.

```jsonc
// .i18n-works/locales/de.json
{
  "messages": {
    "msg_a1": "Dokument speichern",
    "msg_a2": "Speichern",
    "msg_a3": "Du hast",
  },
  "sources": {
    "msg_a1": "Save the current document",
    "msg_a2": "Save",
    "msg_a3": "You have",
  },
}
```

Each locale file has two parts: `messages` (the translations) and `sources` (the source text each translation was made from).

- Translations never overwrite an existing entry silently.
- If the source text changes, the stored `sources` entry no longer matches, so the message is translated again.

## Provider fallback

```mermaid
flowchart TD
    batch["Batch of messages"] --> primary["Primary provider"]
    primary -->|"all translated"| store["Store translations"]
    primary -->|"some missing or failed"| next["Next provider, in declaration order"]
    next -->|"translated"| store
    next -->|"still missing"| src["Keep source text, retry on next build"]
```

Fallback runs per batch. See [Multiple providers and fallback](../../providers/multiple-providers/).

## Checking translations

A provider's output is checked before it is stored. Translations that drop or add a placeholder, fail to parse as ICU, or come back empty are rejected. The `validation` option adds checks for untranslated text and unusual length. A rejected message is not stored, so it shows the source text and is requested again on the next build. See [Translation checks](../../configuration/plugin-options/#translation-checks).

Translations need a provider. Without one, untranslated messages show the source text. See [Choosing a provider](../../providers/choosing-a-provider/#provider-requirement).
