---
title: Install in TanStack Start
description: Set up i18n-works in a TanStack Start project. Add i18nWorks() first in the Vite plugins, ahead of Nitro, tanstackStart() and the React plugin.
---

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

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
