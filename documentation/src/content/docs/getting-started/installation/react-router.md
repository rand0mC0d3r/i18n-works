---
title: Install in React Router 8
description: Set up i18n-works in a React Router 8 project. Add i18nWorks() before reactRouter() and set include so the app/ folder is scanned.
icon: react-router
---

![Four-step Hello World setup for React Router 8 with i18n-works](../../../../assets/i18n-works/installation/react-router.jpg)

Complete [steps 1 to 3](../) first. This page covers the React Router 8 part of step 4.

## Install React Router 8 and its Vite plugin

The example pins `react-router` 8.5.3 with React 19.3.1. React Router 8 needs Node.js 22.22 or later, which is higher than the 22.18 floor for i18n-works itself.

```sh
npm install react-router @react-router/node
npm install -D @react-router/dev
```

## Add the plugins

Add `i18nWorks()` before `reactRouter()`:

```ts title="vite.config.ts"
import { reactRouter } from "@react-router/dev/vite";
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), reactRouter()],
});
```

## Scan the app/ folder

React Router keeps route code in `app/`, but the default `include` only scans `src/`. Set `include` in `i18n-works.config.js`, or the registry stays empty:

```js title="i18n-works.config.js"
export default {
  locales: ["en", "de"],
  sourceLocale: "en",
  include: ["app/**/*.{ts,tsx,js,jsx}"],
};
```

## Use t() in your components

```tsx title="app/components/Save.tsx"
import { t } from "virtual:i18n-works";

export function Save() {
  return <h1>{t("Save")}</h1>;
}
```

## Values and plurals

Pass values as the second argument. `tt()` chooses the plural form from `count`:

```tsx title="app/components/Inbox.tsx"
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

The [React Router 8 example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-react-router) in the repository uses this setup. It ships committed translations, so it builds without an API key.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
