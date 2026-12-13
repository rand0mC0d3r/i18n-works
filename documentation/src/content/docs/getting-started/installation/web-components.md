---
title: Install for Web Components
description: Set up i18n-works for native Web Components with Vite. No framework plugin is needed, so i18nWorks() is the only plugin.
icon: web-components
---

![Four-step Hello World setup for Web Components with i18n-works](../../../../assets/i18n-works/installation/web-components.jpg)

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

## Values and plurals

Pass values as the second argument. `tt()` chooses the plural form from `count`:

```ts title="src/inbox-element.ts"
import { t, tt } from "virtual:i18n-works";

class InboxElement extends HTMLElement {
  connectedCallback() {
    const name = this.getAttribute("name") ?? "";
    const count = Number(this.getAttribute("count") ?? 0);
    this.textContent = `${t("Hello {name}", { name })} ${tt("{count} files", { count })}`;
  }
}

customElements.define("inbox-element", InboxElement);
```

For more option sets, see [configuration examples](../../../configuration/examples/). To let users switch languages at runtime, see the [runtime locale switcher](../../../guides/runtime-locale-switcher/).

## Example

The [Web Components example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-web-components) in the repository uses this setup. It ships committed translations, so it builds without an API key.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
