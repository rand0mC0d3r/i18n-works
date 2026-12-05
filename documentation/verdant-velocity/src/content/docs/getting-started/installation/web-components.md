---
title: Install for Web Components
description: Set up i18n-works for native Web Components with Vite. No framework plugin is needed, so i18nWorks() is the only plugin.
---

Complete [steps 1 to 3](../) first. This page covers the Web Components part of step 4.

## Add the plugin

No framework plugin is needed. `i18nWorks()` is the only plugin:

```ts title="vite.config.ts"
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks()],
});
```

## Use t() in your custom elements

```ts title="src/greeting-card.ts"
import { t } from "virtual:i18n-works";

class GreetingCard extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<h2>${t("Welcome to Web Components")}</h2>`;
  }
}

customElements.define("greeting-card", GreetingCard);
```

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
