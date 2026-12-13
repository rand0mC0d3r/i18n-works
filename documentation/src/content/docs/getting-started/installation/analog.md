---
title: Install in AnalogJS
description: Set up i18n-works in an AnalogJS and Angular project with @i18n-works/framework-analog.
icon: analog
---

Complete [steps 1 to 3](../) first. AnalogJS compiles Angular components from disk through `@analogjs/vite-plugin-angular`, which discards pre-compilation Vite transforms. `@i18n-works/framework-analog` replaces the default Vite plugin, extracts `t()`, `tt()` and `tauto()` calls from TypeScript and Angular component templates, and rewrites the compiled JavaScript after Angular emits it.

## Install the adapter

Install `i18n-works` and the AnalogJS adapter:

```sh
npm install -D i18n-works @i18n-works/framework-analog
```

Tested with `@analogjs/platform` 3.1.0, `@analogjs/vite-plugin-angular` 3.1.0, `@angular/core` 22.3.3, TypeScript 6.0.3 and Vite 8.4.2 on Node.js 22.18 or later.

## Configure Vite

Use `@i18n-works/framework-analog` in `vite.config.ts` instead of the default `i18n-works` Vite plugin:

```ts title="vite.config.ts"
import analog from "@analogjs/platform";
import angular from "@analogjs/vite-plugin-angular";
import i18nWorks from "@i18n-works/framework-analog";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [analog(), angular(), i18nWorks()],
  resolve: {
    mainFields: ["module"],
  },
});
```

All options live in `i18n-works.config.js` at the project root. Call `i18nWorks()` with no arguments.

## Use t() in components and templates

Call `t()`, `tt()` and `tauto()` directly in TypeScript fields, methods or Angular signals. To call them inside an inline `template` or external `templateUrl` file, expose the imported helper on the component class (for example `protected readonly t = t`):

```ts title="src/app/pages/index.page.ts"
import { Component, computed, signal } from "@angular/core";
import { t, tt } from "virtual:i18n-works";

@Component({
  selector: "app-home",
  template: `
    <h1>{{ heading() }}</h1>
    <button [title]="t('Save the current document')" type="button">{{ t("Save") }}</button>
    <p>{{ t("Hello, {name}", { name: user() }) }}</p>
  `,
})
export default class HomePage {
  protected readonly t = t;
  protected readonly user = signal("Ada");
  protected readonly count = signal(3);
  protected readonly heading = computed(() => tt("{count} items", { count: this.count() }));
}
```

External templates referenced through `templateUrl: "./greeting.component.html"` are extracted automatically when the component class binds `t`, `tt` or `tauto`, and edits to those `.html` files re-index the owning component in dev mode.

## Virtual module types

Add a declaration file so TypeScript and Angular's strict template checker recognize `virtual:i18n-works`:

```ts title="src/i18n-works-virtual.d.ts"
declare module "virtual:i18n-works" {
  export const locales: readonly string[];
  export function getLocale(): string;
  export function setLocale(locale: string): Promise<void>;
  export function subscribe(listener: (locale: string) => void): () => void;
  export function t(source: string, values?: Record<string, unknown>): string;
  export function tt(source: string, values: Record<string, unknown>, context?: string): string;
  export function tauto(source: string, valuesOrHint?: Record<string, unknown> | string, hint?: string): string;
}
```

## Runtime locale switching

With `delivery: "runtime"`, subscribe to locale changes with a signal so Angular updates templates reactively:

```ts
import { DestroyRef, inject, signal } from "@angular/core";
import { getLocale, setLocale, subscribe } from "virtual:i18n-works";

protected readonly locale = signal(getLocale());

public constructor() {
  const unsubscribe = subscribe((next) => this.locale.set(next));
  inject(DestroyRef).onDestroy(unsubscribe);
}
```

Read `this.locale()` inside any `computed()` that calls `t()` or `tt()`, and call `setLocale(code)` when the user selects another language.

## Example

The [AnalogJS example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-analog) demonstrates TypeScript calls, inline templates, external `templateUrl` files, build delivery (`build:de`) and runtime delivery (`build:runtime`) using an offline deterministic provider.
