---
title: Runtime locale switcher
description: Ship every locale in one bundle and let users switch language in the browser.
---

Use runtime delivery with a switcher component. Configure the plugin so every locale ships in one bundle:

```js
// vite-i18n.config.js
export default { locales: ["en", "de", "fr"], delivery: "runtime" }; // no provider: source text is shown until translations exist
```

Keep `i18nWorks()` before the React plugin in `vite.config.ts`:

```ts
// vite.config.ts
import react from "@vitejs/plugin-react";
import i18nWorks from "i18n-works";

export default { plugins: [i18nWorks(), react()] }; // keep i18nWorks before the React plugin
```

Then render a select that calls `setLocale()`:

```tsx
// src/LocaleSwitcher.tsx
import { useSyncExternalStore } from "react";
import { getLocale, getVersion, locales, setLocale, subscribe } from "virtual:i18n-works";

export function LocaleSwitcher() {
  // Re-render when the locale or any catalogue changes
  useSyncExternalStore(subscribe, getVersion, getVersion);
  return (
    <select value={getLocale()} onChange={(e) => setLocale(e.target.value)}>
      {locales.map((code) => (
        <option key={code} value={code} translate="no">
          {code}
        </option>
      ))}
    </select>
  );
}
```

:::note
If the component's `t()` calls run at module level, read [Module-level translations](../../guides/delivery-modes/#module-level-translations) first.
:::
