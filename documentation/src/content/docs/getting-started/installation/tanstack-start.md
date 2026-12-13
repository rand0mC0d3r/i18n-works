---
title: Install in TanStack Start
description: Set up i18n-works in a TanStack Start project. Add i18nWorks() first in the Vite plugins, ahead of Nitro, tanstackStart() and the React plugin.
icon: tanstack-start
---

![Four-step Hello World setup for TanStack Start with i18n-works](../../../../assets/i18n-works/installation/tanstack-start.jpg)

Complete [steps 1 to 3](../) first. This page covers the TanStack Start part of step 4.

## Install TanStack Start and its Vite plugin

Install TanStack Start, its Vite plugin and Nitro, which the example uses for the server. The example pins `@tanstack/react-start` 1.170.1 and `@tanstack/react-router` 1.171.0 with React 19.3.1.

```sh
npm install @tanstack/react-start @tanstack/react-router nitro
npm install -D @vitejs/plugin-react
```

## Add the plugins

Keep `i18nWorks()` first, ahead of `nitro()`, `tanstackStart()` and `viteReact()`, as the example does.

```ts title="vite.config.ts"
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import i18nWorks from "i18n-works";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), nitro(), tanstackStart(), viteReact()],
});
```

## Use t() in your components

```tsx title="src/components/Save.tsx"
import { t } from "virtual:i18n-works";

export function Save() {
  return <h1>{t("Save")}</h1>;
}
```

## Values and plurals

Pass values as the second argument. `tt()` chooses the plural form from `count`:

```tsx title="src/components/Inbox.tsx"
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

The [TanStack Start example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-tanstack-start) in the repository uses this setup. It ships committed translations, so it builds without an API key.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
