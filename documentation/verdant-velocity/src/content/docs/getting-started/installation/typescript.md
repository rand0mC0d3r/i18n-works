---
title: Install in plain TypeScript
description: Set up i18n-works in a plain TypeScript project with Vite. No framework plugin is needed, so i18nWorks() is the only plugin.
---

Complete [steps 1 to 3](../) first. This page covers the plain TypeScript part of step 4.

## Add the plugin

No framework plugin is needed. Use the same `vite.config.ts` as the [Web Components](../web-components/) guide:

```ts title="vite.config.ts"
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks()],
});
```

## Use t() in any module

Import `t` in any `.ts` module:

```ts title="src/messages.ts"
import { t } from "virtual:i18n-works";

export function fileSummary(count: number): string {
  return t("{count} files", { count });
}
```

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
