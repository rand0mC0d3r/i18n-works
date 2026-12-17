---
title: Runtime locale switcher
description: Ship every locale in one bundle and let users switch language in the browser.
icon: translate
---

![Four-step in-browser runtime locale switching flow in i18n-works](../../../assets/i18n-works/runtime-locale-switcher.jpg)

Use runtime delivery with a switcher component. Configure the plugin so every locale ships in one bundle:

```js
// i18n-works.config.js
export default { locales: ["en", "de", "fr"], delivery: "runtime" }; // no provider: source text is shown until translations exist
```

Keep `i18nWorks()` before your framework's Vite plugin in `vite.config.ts`. React is shown here:

```ts
// vite.config.ts
import react from "@vitejs/plugin-react";
import i18nWorks from "i18n-works/vite";

export default { plugins: [i18nWorks(), react()] }; // keep i18nWorks before the framework plugin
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

Solid, Svelte, Vue and Preact use the same `subscribe`, `getVersion` and `setLocale` exports. Solid keeps the version in a signal, and Svelte exposes it as a readable store:

```tsx
// Solid: src/LocaleSwitcher.tsx
import { createMemo, createSignal, onCleanup } from "solid-js";
import { getLocale, getVersion, locales, setLocale, subscribe } from "virtual:i18n-works";

export function LocaleSwitcher() {
  const [version, setVersion] = createSignal(getVersion());
  onCleanup(subscribe(() => setVersion(getVersion())));
  // Reading the signal makes the memo, and the select, update when the locale or any catalogue changes
  const current = createMemo(() => (version(), getLocale()));
  return (
    <select value={current()} onChange={(e) => setLocale(e.currentTarget.value)}>
      {locales.map((code) => (
        <option value={code} translate="no">
          {code}
        </option>
      ))}
    </select>
  );
}
```

```svelte
<!-- src/LocaleSwitcher.svelte -->
<script lang="ts">
  import { derived, readable } from "svelte/store";
  import { getLocale, getVersion, locales, setLocale, subscribe } from "virtual:i18n-works";

  // Updates on any locale or catalogue change
  const version = readable(getVersion(), (set) => subscribe(() => set(getVersion())));
  const current = derived(version, () => getLocale());
</script>

<select value={$current} onchange={(e) => setLocale(e.currentTarget.value)}>
  {#each locales as code (code)}
    <option value={code} translate="no">{code}</option>
  {/each}
</select>
```

Preact also uses hooks, but it re-renders only the component that holds state. Subscribe in a root component that renders the switcher and the rest of the page, so the translated text updates too:

```tsx
// src/Root.tsx
import { useEffect, useState } from "preact/hooks";
import { getVersion, subscribe } from "virtual:i18n-works";

import { App } from "./App";
import { Switcher } from "./Switcher";

export function Root() {
  const [, setVersion] = useState(getVersion());
  useEffect(() => subscribe(() => setVersion(getVersion())), []);
  return (
    <>
      <Switcher />
      <App />
    </>
  );
}
```

```tsx
// src/Switcher.tsx
import { getLocale, locales, setLocale } from "virtual:i18n-works";

export function Switcher() {
  return (
    <select value={getLocale()} onChange={(e) => void setLocale(e.currentTarget.value)}>
      {locales.map((code) => (
        <option key={code} value={code} translate="no">
          {code}
        </option>
      ))}
    </select>
  );
}
```

Vue uses the same pattern in `<script setup>`. The ref it updates is read in the template, so the component re-renders when the catalogue changes:

```vue
<!-- src/LocaleSwitcher.vue -->
<script setup lang="ts">
import { ref, onUnmounted } from "vue";
import { getLocale, getVersion, locales, setLocale, subscribe } from "virtual:i18n-works";

// Updates on any locale or catalogue change
const version = ref(getVersion());
const unsubscribe = subscribe(() => {
  version.value = getVersion();
});
onUnmounted(unsubscribe);
</script>

<template>
  <select :value="getLocale()" @change="setLocale(($event.target as HTMLSelectElement).value)">
    <option v-for="code in locales" :key="code" :value="code" translate="no">{{ code }}</option>
  </select>
</template>
```

Astro components run on the server, so a switcher only works as a client-side island. Use build delivery for Astro until runtime delivery is verified there.

:::note
If the component's `t()` calls run at module level, read [Module-level translations](../../guides/delivery-modes/#module-level-translations) first.
:::
