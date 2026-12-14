---
title: subscribe()
description: Examples of using subscribe() from virtual:i18n-works to listen for locale switches and dev-server catalogue updates.
icon: rocket
---

`subscribe()` registers a listener that runs whenever the active locale changes or the dev server pushes an updated catalogue for the active locale. It returns an unsubscribe function. Import it from `virtual:i18n-works`.

## Signature

```ts
import { subscribe } from "virtual:i18n-works";

function subscribe(listener: (locale: string) => void): () => void;
```

## Re-rendering a vanilla TypeScript view

Re-render DOM nodes whenever the locale changes, and keep the returned cleanup callback for teardown:

```ts title="src/banner.ts"
import { subscribe, t } from "virtual:i18n-works";

export function mountBanner(target: HTMLElement): () => void {
  const render = () => {
    target.textContent = t("All changes saved");
  };

  render();
  return subscribe(() => render());
}
```

## Updating a Web Component on connect and disconnect

Subscribe in `connectedCallback` and call the returned unsubscribe function in `disconnectedCallback` to avoid leaking listeners:

```ts title="src/LocalizedBadge.ts"
import { subscribe, t } from "virtual:i18n-works";

export class LocalizedBadge extends HTMLElement {
  private unsubscribe?: () => void;

  connectedCallback(): void {
    this.render();
    this.unsubscribe = subscribe(() => this.render());
  }

  disconnectedCallback(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private render(): void {
    this.textContent = t("Beta");
  }
}

customElements.define("localized-badge", LocalizedBadge);
```

## Keeping `<title>` and `<html lang>` in sync

The listener receives the newly active `locale` code as its argument:

```ts title="src/head.ts"
import { getLocale, subscribe, t } from "virtual:i18n-works";

function syncHead(locale: string): void {
  document.documentElement.lang = locale;
  document.title = t("Workspace — Acme");
}

export function initHeadSync(): () => void {
  syncHead(getLocale());
  return subscribe(syncHead);
}
```

## Behaviour and notes

- **Deduplicated in a `Set`.** Registering the exact same listener reference twice only invokes it once per update.
- **No immediate invocation.** `subscribe()` does not call `listener` when registered; render once initially (or pair with [`getVersion()`](../get-version/) in `useSyncExternalStore`).
- **Fires on both switches and HMR.** In development, editing a string or catalogue file pushes an `"i18n-works:update"` event; if the active locale is updated, every subscriber is notified with the current locale.

## Related

- [`getVersion()`](../get-version/) — monotonic counter that advances before subscribers run
- [`setLocale()`](../set-locale/) — triggers subscribers after loading a catalogue
- [`getLocale()`](../get-locale/) — read the current locale outside a listener
- [Runtime locale switcher](../../guides/runtime-locale-switcher/)
