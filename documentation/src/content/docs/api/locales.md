---
title: locales
description: Examples of using the locales array exported from virtual:i18n-works to render language selectors and validate locale codes.
icon: open-book
---

`locales` is a runtime array containing every BCP 47 locale code whose catalogue is wired into the current build, matching the `locales` option in `i18n-works.config.js`. Import it from `virtual:i18n-works`.

:::note
`i18n-works` also exports a separate `locales` preset object (such as `locales.EUROPE`) for use inside `i18n-works.config.js`. See [Locale groups](../../guides/locale-groups/) for that configuration export.
:::

## Signature

```ts
import { locales } from "virtual:i18n-works";

const locales: string[];
```

## Rendering a language dropdown with human-readable names

Combine `locales` with `Intl.DisplayNames` to display each supported language in its own native name:

```tsx title="src/LanguageSelect.tsx"
import { useSyncExternalStore } from "react";
import { getLocale, getVersion, locales, setLocale, subscribe } from "virtual:i18n-works";

function nativeLanguageName(code: string): string {
  try {
    return new Intl.DisplayNames([code], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function LanguageSelect() {
  useSyncExternalStore(subscribe, getVersion, getVersion);

  return (
    <select aria-label="Language" value={getLocale()} onChange={(e) => void setLocale(e.target.value)}>
      {locales.map((code) => (
        <option key={code} value={code} translate="no">
          {nativeLanguageName(code)} ({code})
        </option>
      ))}
    </select>
  );
}
```

## Validating a locale from a URL query or route parameter

Check incoming URL parameters against `locales` before calling [`setLocale()`](../set-locale/):

```ts title="src/url-locale.ts"
import { locales, setLocale } from "virtual:i18n-works";

export async function applyLocaleFromUrl(search = window.location.search): Promise<boolean> {
  const requested = new URLSearchParams(search).get("lang");
  if (requested === null || !locales.includes(requested)) return false;
  await setLocale(requested);
  return true;
}
```

## Rendering a button bar of supported locales

```ts title="src/switcher.ts"
import { getLocale, locales, setLocale, subscribe } from "virtual:i18n-works";

export function mountLanguageButtons(container: HTMLElement): () => void {
  const render = () => {
    const active = getLocale();
    container.replaceChildren(
      ...locales.map((code) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = code.toUpperCase();
        button.setAttribute("aria-pressed", String(code === active));
        button.addEventListener("click", () => void setLocale(code));
        return button;
      }),
    );
  };

  render();
  return subscribe(render);
}
```

## Behaviour and notes

- **Derived from configured catalogues.** `locales` is constructed as `Object.keys(loaders)` inside the generated virtual module, so it always reflects the exact set of locale catalogues available to the runtime.
- **Treat as read-only.** Do not mutate the array in place; internal helpers such as [`resolveSupported()`](../resolve-supported/) read from it.

## Related

- [`getLocale()`](../get-locale/) — read the currently active locale
- [`setLocale()`](../set-locale/) — switch to another locale from `locales`
- [`resolveSupported()`](../resolve-supported/) — match browser preferences against `locales`
- [Runtime locale switcher](../../guides/runtime-locale-switcher/)
