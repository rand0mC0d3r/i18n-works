# @i18n-works/analog

The AnalogJS Vite plugin and Angular template adapter for [i18n-works](https://github.com/rand0mC0d3r/i18n-works).

AnalogJS compiles Angular components from disk through `@analogjs/vite-plugin-angular`, which discards pre-compilation Vite transforms. This adapter extracts `t()`, `tt()` and `tauto()` calls from TypeScript code as well as inline and external Angular templates, then rewrites the compiled JavaScript after Angular emits it.

## Install

```sh
npm install -D i18n-works @i18n-works/analog
```

## Setup

Add the plugin to `vite.config.ts`:

```ts
import analog from "@analogjs/platform";
import angular from "@analogjs/vite-plugin-angular";
import i18nWorks from "@i18n-works/analog";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [analog(), angular(), i18nWorks()],
});
```

Place your i18n options in `i18n-works.config.js` at the project root, as with every other i18n-works plugin.

Reference `/// <reference types="@i18n-works/analog/client" />` in a `.d.ts` file (or use `i18n-works/client`) for `virtual:i18n-works` TypeScript declarations.

## Dependencies

It depends on `@i18n-works/build`, `@i18n-works/compiler`, and `@i18n-works/core`.

## Usage in components

Use `t()` directly in TypeScript properties, methods or signals, or expose `t` on the component class to call it from inline `template` or external `templateUrl` templates:

```ts
import { Component } from "@angular/core";
import { t } from "virtual:i18n-works";

@Component({
  selector: "app-home",
  template: `<h1>{{ t("Welcome to Analog") }}</h1>`,
})
export class HomeComponent {
  protected readonly t = t;
}
```
