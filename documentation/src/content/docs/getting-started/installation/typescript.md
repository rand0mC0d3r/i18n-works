---
title: Install in plain TypeScript
description: Set up i18n-works in a plain TypeScript project with Vite. No framework plugin is needed, so i18nWorks() is the only plugin.
icon: typescript
---

![Four-step Hello World setup for plain TypeScript with i18n-works](../../../../assets/i18n-works/installation/typescript.jpg)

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

## Values and plurals

Pass values as the second argument. `tt()` chooses the plural form from `count`:

```ts title="src/summary.ts"
import { t, tt } from "virtual:i18n-works";

export function summary(name: string, count: number): string {
  return `${t("Hello {name}", { name })}. ${tt("{count} files", { count })}`;
}
```

For more option sets, see [configuration examples](../../../configuration/examples/). To let users switch languages at runtime, see the [runtime locale switcher](../../../guides/runtime-locale-switcher/).

## Example

The [plain TypeScript example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-typescript) in the repository uses this setup. It ships committed translations, so it builds without an API key.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
