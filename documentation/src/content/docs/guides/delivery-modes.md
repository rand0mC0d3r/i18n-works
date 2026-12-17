---
title: Delivery modes
description: Choose between build delivery (one bundle per locale) and runtime delivery (one bundle, locale switched in the browser), and handle module-level translations.
icon: cloud-download
---

![Comparison of build delivery and runtime delivery modes in i18n-works](../../../assets/i18n-works/delivery-modes.jpg)

```mermaid
flowchart TD
    start["Transform source"] --> mode{"delivery?"}
    mode -->|"build (default)"| b["Bake one locale's text into the code<br/>set by locale or I18N_WORKS_LOCALE"]
    mode -->|"runtime"| r["Wrap text in lookups<br/>catalogues loaded on demand"]
    b --> bout["One bundle per locale"]
    r --> rout["One bundle, switch with setLocale()"]
```

|                                      | `build` (default)                               | `runtime`                      |
| ------------------------------------ | ----------------------------------------------- | ------------------------------ |
| Bundles                              | One per locale                                  | One for all locales            |
| Locale chosen                        | At build time (`locale` or `I18N_WORKS_LOCALE`) | In the browser (`setLocale()`) |
| Only the chosen locale is translated | Yes, when a locale is set explicitly            | No, all configured locales     |
| Unknown locale                       | Fails the build                                 | —                              |

For shipped browser bundle sizes and `dist/` footprint across bundlers and frameworks, see [Dist & bundle footprint](../../reference/dist-footprint/).

## Build delivery

Use `I18N_WORKS_LOCALE=de vite build` (on Windows, `cross-env I18N_WORKS_LOCALE=de vite build`) or `locale: "de"` in the plugin options, typically in a CI build matrix. When a locale is set explicitly, only that locale is translated during the build. Without one, all configured locales are translated. An unknown locale fails the build.

See [CI builds per locale](../../guides/ci-builds/) for a matrix example.

## Runtime delivery

Each `t("...")` string is replaced with a `lookup(id, source)` call, and catalogues are fetched on demand. Import the API from the virtual module:

```ts
import { getLocale, locales, resolveSupported, setLocale, subscribe, t } from "virtual:i18n-works";

setLocale(resolveSupported(navigator.languages)); // call before first render
```

- `tpick`, `createLocaleLoader` and `resolveLocale` are also exported from the `i18n-works/runtime` subpath, which holds only the browser-safe runtime helpers, so plugin code stays out of client bundles. Import `tpick` from there in client code. `tpick(variable, options, fallback = "other")` returns the option whose key equals the value of a single variable, for example `tpick({ status }, { online: t("Online"), other: t("Unknown") })`.
- `subscribe(listener)` returns an unsubscribe function.
- `getVersion()` changes whenever the locale or the catalogues change, so `useSyncExternalStore(subscribe, getVersion, getVersion)` re-renders components that read `t()` during render.

For a complete component, see [Runtime locale switcher](../../guides/runtime-locale-switcher/).

## Module-level translations

A `t()` call outside any function, for example `const title = t("Documents");` at the top of a file, runs while the module is imported, before anything can call `setLocale()`. When the build contains such calls, the plugin changes how the locale is chosen:

- The locale is stored in `localStorage` under `i18n-works:locale`. On startup, the stored locale is applied if it is in `locales`, otherwise `resolveSupported(navigator.languages)` is used. This happens before any module is evaluated, using top-level await.
- `setLocale(code)` saves the choice and reloads the page, so module-level calls are re-evaluated in the new locale.
- Do not call `setLocale(...)` at startup. It would overwrite the saved choice on every load. Let the plugin choose the starting locale, and call `setLocale()` only from a language switcher.
- Top-level await must be supported by your build target. Apps without module-level calls keep the behaviour above.
- Components wrapped in `memo` must subscribe themselves, or they keep the old text until their props change.
- Add `/// <reference types="i18n-works/client" />` in a `.d.ts` file (or `"types": ["i18n-works/client"]` in `tsconfig.json`; also exported by `@i18n-works/runtime/client`, `@i18n-works/next/client`, `@i18n-works/parcel/client`, and `@i18n-works/analog/client`) so TypeScript recognizes `virtual:i18n-works` (see [examples/framework-react/src/i18n-works-virtual.d.ts](https://github.com/rand0mC0d3r/i18n-works/blob/main/examples/framework-react/src/i18n-works-virtual.d.ts)). The example app uses this mode with a locale switcher.
