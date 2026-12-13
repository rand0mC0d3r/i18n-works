---
title: Install in Preact
description: Set up i18n-works in a Preact project with Vite. Use preact 10.5.2 or later with @preact/preset-vite, add i18nWorks() before preact(), then import t from virtual:i18n-works.
icon: preact
---

![Four-step Hello World setup for Preact with i18n-works](../../../../assets/i18n-works/installation/preact.jpg)

Complete [steps 1 to 3](../) first. This page covers the Preact part of step 4.

## Install Preact and its Vite preset

`preact` 10.5.2 with `@preact/preset-vite` 2.5.0 and Vite 4.4.0 is the minimum tested combination. `preact` 10.5.0 and 10.5.1 do not build, because their `preact/jsx-runtime` export points to a file that is not in the package. Preact 11.3.0 with `@preact/preset-vite` 2.10.6 and Vite 8.4.2 is the latest tested.

```sh
npm install preact
npm install -D @preact/preset-vite
```

These commands install the latest versions. To pin the minimum tested versions instead, run `npm install preact@10.5.2` and `npm install -D @preact/preset-vite@2.5.0`.

## Add the plugins

Add `i18nWorks()` before `preact()`:

```ts title="vite.config.ts"
import preact from "@preact/preset-vite";
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), preact()],
});
```

```html title="index.html"
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.tsx"></script>
</body>
```

## Use t() in your components

```tsx title="src/main.tsx"
import { render } from "preact";
import { t } from "virtual:i18n-works";

function App() {
  return <h1>{t("Save")}</h1>;
}

render(<App />, document.getElementById("root")!);
```

To let visitors switch languages in the browser, see [Runtime locale switcher](../../../guides/runtime-locale-switcher/).

## Values and plurals

Pass values as the second argument. `tt()` chooses the plural form from `count`:

```tsx title="src/Inbox.tsx"
import { t, tt } from "virtual:i18n-works";

export function Inbox({ name, count }: { name: string; count: number }) {
  return (
    <>
      <p>{t("Hello {name}", { name })}</p>
      <p>{tt("{count} files", { count })}</p>
    </>
  );
}
```

For more option sets, see [configuration examples](../../../configuration/examples/). To let users switch languages at runtime, see the [runtime locale switcher](../../../guides/runtime-locale-switcher/).

## Example

The [Preact example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-preact) in the repository uses this setup. It uses an offline fake provider, so it builds without an API key.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
