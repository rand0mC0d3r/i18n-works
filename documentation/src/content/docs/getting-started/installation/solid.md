---
title: Install in Solid
description: Set up i18n-works in a Solid project with Vite. Use solid-js 1.x with vite-plugin-solid, add i18nWorks() before solid(), then import t from virtual:i18n-works.
icon: solid
---

![Four-step Hello World setup for Solid with i18n-works](../../../../assets/i18n-works/installation/solid.jpg)

Complete [steps 1 to 3](../) first. This page covers the Solid part of step 4.

## Install Solid and its Vite plugin

`solid-js` 1.9.16 with `vite-plugin-solid` 2.11.17 is the minimum tested combination. `solid-js` 1.7.2 does not work with `vite-plugin-solid` 2.11.17. Solid 2 is not tested with this plugin, and `vite-plugin-solid` 2.11.17 does not accept it, so keep `solid-js` on the 1.x line.

```sh
npm install solid-js@^1.9.16
npm install -D vite-plugin-solid
```

## Add the plugins

Add `i18nWorks()` before `solid()`:

```ts title="vite.config.ts"
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
  plugins: [i18nWorks(), solid()],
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
import { render } from "solid-js/web";
import { t } from "virtual:i18n-works";

function App() {
  return <h1>{t("Save")}</h1>;
}

render(() => <App />, document.getElementById("root")!);
```

## Values and plurals

Pass values as the second argument. `tt()` chooses the plural form from `count`:

```tsx title="src/Inbox.tsx"
import { t, tt } from "virtual:i18n-works";

export function Inbox(props: { name: string; count: number }) {
  return (
    <>
      <p>{t("Hello {name}", { name: props.name })}</p>
      <p>{tt("{count} files", { count: props.count })}</p>
    </>
  );
}
```

For more option sets, see [configuration examples](../../../configuration/examples/). To let users switch languages at runtime, see the [runtime locale switcher](../../../guides/runtime-locale-switcher/).

## Example

The [Solid example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-solid) in the repository uses this setup. It uses an offline fake provider, so it builds without an API key.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
