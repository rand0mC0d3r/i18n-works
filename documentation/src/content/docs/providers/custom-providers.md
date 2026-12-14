---
title: Custom providers
description: Write your own translation provider with a translate method, return partial results, and handle errors.
icon: puzzle
---

![Three-step custom TranslationProvider flow from TranslationRequest input through translate() to a returned translation map or PartialTranslationError](../../../assets/i18n-works/custom-providers.jpg)

Any object with a `translate` method works:

```ts
import type { TranslationProvider } from "i18n-works";

const custom: TranslationProvider = {
  async translate({ sourceLocale, targetLocale, messages }) {
    const out: Record<string, string> = {};
    for (const m of messages) {
      out[m.id] = await callYourService(m.source, targetLocale);
    }
    return out;
  },
};
```

Return only the IDs you translated. Empty or non-string values are dropped. Throw `PartialTranslationError` to keep a partial result.

## Interface

Any object with this shape can be passed as `provider`:

```ts
interface TranslationProvider {
  translate(input: {
    sourceLocale: string;
    targetLocale: string;
    messages: TranslationRequest[];
  }): Promise<Record<string, string>>; // message ID -> translated text
}

interface TranslationRequest {
  id: string; // opaque ID to echo back in the result
  source: string; // English text
  context: string; // component the call sits in, or "<module>" at top level
}
```

- Return only the IDs you translated. Omitted IDs stay in the source language and are requested again on the next build.
- To keep partial results, throw `PartialTranslationError` (exported from the package) with the translations you have and the number of failed messages.
- Any other error fails the whole locale, which keeps its previous file.
