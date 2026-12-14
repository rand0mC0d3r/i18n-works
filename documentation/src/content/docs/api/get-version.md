---
title: getVersion()
description: Examples of using getVersion() from virtual:i18n-works to trigger reactive re-renders across React, Solid, Svelte, Vue, and Preact.
icon: clock
---

`getVersion()` returns a monotonically increasing number that increments every time the active locale changes or the Vite dev server pushes an updated catalogue for the active locale via HMR. Import it from `virtual:i18n-works`.

Using `getVersion()` instead of [`getLocale()`](../get-locale/) as your reactive snapshot ensures components also re-render during development when a translation changes while the locale code itself stays the same.

## Signature

```ts
import { getVersion } from "virtual:i18n-works";

function getVersion(): number;
```

## React with `useSyncExternalStore`

Wrap `subscribe` and `getVersion` in a small hook so any component (including `React.memo` components) re-renders on locale switches and catalogue HMR updates:

```tsx title="src/useI18n.ts"
import { useSyncExternalStore } from "react";
import { getLocale, getVersion, subscribe } from "virtual:i18n-works";

export function useI18n(): { locale: string; version: number } {
  const version = useSyncExternalStore(subscribe, getVersion, getVersion);
  return { locale: getLocale(), version };
}
```

```tsx title="src/Header.tsx"
import { memo } from "react";
import { t } from "virtual:i18n-works";

import { useI18n } from "./useI18n";

export const Header = memo(function Header() {
  useI18n();
  return <h1>{t("Dashboard")}</h1>;
});
```

## Solid signal

```tsx title="src/i18n-signal.ts"
import { createSignal, onCleanup } from "solid-js";
import { getVersion, subscribe } from "virtual:i18n-works";

export function useI18nVersion(): () => number {
  const [version, setVersion] = createSignal(getVersion());
  onCleanup(subscribe(() => setVersion(getVersion())));
  return version;
}
```

## Svelte readable store

```ts title="src/i18n-store.ts"
import { readable } from "svelte/store";
import { getVersion, subscribe } from "virtual:i18n-works";

export const i18nVersion = readable(getVersion(), (set) => subscribe(() => set(getVersion())));
```

## Vue composable

```ts title="src/useI18nVersion.ts"
import { getVersion, subscribe } from "virtual:i18n-works";
import { onUnmounted, ref } from "vue";
import type { Ref } from "vue";

export function useI18nVersion(): Ref<number> {
  const version = ref(getVersion());
  const unsubscribe = subscribe(() => {
    version.value = getVersion();
  });
  onUnmounted(unsubscribe);
  return version;
}
```

## Preact root subscription

Preact only re-renders the component that owns the state, so read `getVersion()` in a root component that wraps the page:

```tsx title="src/Root.tsx"
import { useEffect, useState } from "preact/hooks";
import { getVersion, subscribe, t } from "virtual:i18n-works";

export function Root() {
  const [, setVersion] = useState(getVersion());
  useEffect(() => subscribe(() => setVersion(getVersion())), []);

  return <h1>{t("Welcome")}</h1>;
}
```

## Behaviour and notes

- **Starts at `0`.** Increments by `1` each time [`setLocale()`](../set-locale/) activates a loaded catalogue or the dev server pushes a matching `"i18n-works:update"` event.
- **Stable between updates.** Returning the same primitive number between updates satisfies `useSyncExternalStore`'s snapshot stability requirement without extra allocations.

## Related

- [`subscribe()`](../subscribe/) — register a listener for version updates
- [`getLocale()`](../get-locale/) — read the current locale code
- [`setLocale()`](../set-locale/) — switch locales and advance the version
- [Runtime locale switcher](../../guides/runtime-locale-switcher/)
