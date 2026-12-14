---
title: CI builds per locale
description: Build one bundle per locale in a CI matrix by setting the locale or I18N_WORKS_LOCALE.
icon: server
---

![Parallel CI matrix building one localized bundle per locale with i18n-works](../../../assets/i18n-works/ci-builds.jpg)

Set `locale` or the `I18N_WORKS_LOCALE` variable. Only that locale is translated and compiled:

```js
// i18n-works.config.js
import { OpenAICompatibleProvider } from "i18n-works";

export default {
  locales: ["en", "de", "fr"],
  locale: process.env.I18N_WORKS_LOCALE, // undefined = all locales
  provider: new OpenAICompatibleProvider({ apiKey: process.env.OPENAI_API_KEY, model: "gpt-4.1-mini" }),
  failOnMissingProvider: true,
};
```

```yaml
# .github/workflows/build.yml (excerpt)
strategy:
  matrix:
    locale: [en, de, fr]
steps:
  - run: I18N_WORKS_LOCALE=${{ matrix.locale }} npx vite build --outDir dist/${{ matrix.locale }}
```

Each job writes its own bundle into `dist/<locale>`. See [Delivery modes](../../guides/delivery-modes/#build-delivery) for the rules that apply to build delivery.
