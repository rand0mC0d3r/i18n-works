---
title: Install in React
description: Set up i18n-works in a React project with Vite. Add i18nWorks() before the React Vite plugin, then import t from virtual:i18n-works.
icon: react
---

![Four-step Hello World setup for React with i18n-works](../../../../assets/i18n-works/installation/react.jpg)

Complete [steps 1 to 3](../) first. This page covers the React part of step 4.

## Install the React Vite plugin

React 19.0.0 with `@vitejs/plugin-react` 6.0.0 is the minimum tested combination.

```sh
npm install -D @vitejs/plugin-react
```

## Add the plugins

Add `i18nWorks()` before `react()`:

```ts title="vite.config.ts"
import react from "@vitejs/plugin-react";
import i18nWorks from "i18n-works";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [i18nWorks(), react()],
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
import { createRoot } from "react-dom/client";
import { t } from "virtual:i18n-works";

function App() {
  return <h1>{t("Save")}</h1>;
}

createRoot(document.getElementById("root")!).render(<App />);
```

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

The [React example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-react) in the repository uses this setup. It uses hosted providers, so it needs API keys in `.env.local`.

## Next steps

Commit the generated `.i18n-works/` folder, as described in [step 5](../#5-commit-the-generated-files).
