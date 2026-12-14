---
title: setLocale()
description: Examples of using setLocale() from virtual:i18n-works to load a locale catalogue on demand and switch the active language at runtime.
icon: random
---

`setLocale()` asynchronously loads the requested locale's catalogue, activates it, increments the runtime version, and notifies every [`subscribe()`](../subscribe/) listener. Import it from `virtual:i18n-works` in projects configured with `delivery: "runtime"`.

## Signature

```ts
import { setLocale } from "virtual:i18n-works";

function setLocale(locale: string): Promise<void>;
```

## Detecting and applying the browser locale before first render

Resolve `navigator.languages` against the build's supported locales with [`resolveSupported()`](../resolve-supported/) and await `setLocale()` before mounting the UI:

```tsx title="src/main.tsx"
import { createRoot } from "react-dom/client";
import { resolveSupported, setLocale } from "virtual:i18n-works";

import { App } from "./App";

async function start(): Promise<void> {
  const saved = localStorage.getItem("preferred-locale");
  const initial = saved ? resolveSupported([saved, ...navigator.languages]) : resolveSupported(navigator.languages);
  await setLocale(initial);
  createRoot(document.getElementById("root")!).render(<App />);
}

void start();
```

## Switching locales with a loading indicator

Because `setLocale()` returns a `Promise<void>`, you can disable the control or show pending state while the catalogue chunk downloads:

```tsx title="src/LocaleSwitcher.tsx"
import { useState, useSyncExternalStore } from "react";
import { getLocale, getVersion, locales, setLocale, subscribe, t } from "virtual:i18n-works";

export function LocaleSwitcher() {
  useSyncExternalStore(subscribe, getVersion, getVersion);
  const [switching, setSwitching] = useState(false);

  async function handleChange(nextLocale: string): Promise<void> {
    setSwitching(true);
    try {
      await setLocale(nextLocale);
      localStorage.setItem("preferred-locale", nextLocale);
    } finally {
      setSwitching(false);
    }
  }

  return (
    <label>
      {t("Language")}
      <select disabled={switching} value={getLocale()} onChange={(e) => void handleChange(e.target.value)}>
        {locales.map((code) => (
          <option key={code} value={code} translate="no">
            {code}
          </option>
        ))}
      </select>
    </label>
  );
}
```

## Behaviour and notes

- **Unknown locales fall back to `sourceLocale`.** If `locale` is not in [`locales`](../locales/), `setLocale()` loads `sourceLocale` instead.
- **Race-condition safe.** If a user clicks German and then immediately clicks French, an internal request counter ignores the slower German response so the most recent choice always wins.
- **Resilient to load failures.** If fetching the requested catalogue fails, `setLocale()` logs a warning and falls back to `sourceLocale`. If `sourceLocale` also fails to load, it logs an error and keeps the current locale and messages intact.
- **Module-level translations reload the page.** When the build contains top-level `t()` calls outside any function, `setLocale()` writes the chosen locale to `localStorage` under `i18n-works:locale` and calls `location.reload()` (unless `locale` is already active). In that mode, do **not** call `setLocale()` on startup — the runtime already loads the stored or browser locale automatically before modules evaluate. See [Module-level translations](../../guides/delivery-modes/#module-level-translations).

## Related

- [`getLocale()`](../get-locale/) — read the active locale code
- [`resolveSupported()`](../resolve-supported/) — pick the best supported locale from user preferences
- [`subscribe()`](../subscribe/) — react when `setLocale()` finishes
- [Runtime locale switcher](../../guides/runtime-locale-switcher/)
