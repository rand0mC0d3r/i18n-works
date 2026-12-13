---
title: Install in Next.js
description: Set up i18n-works in Next.js with the webpack bundler and the App or Pages Router.
icon: next
---

![Four-step Hello World setup for Next.js with i18n-works](../../../../assets/i18n-works/installation/next.jpg)

Complete [steps 1 to 3](../) first. Next.js support uses the webpack plugin, so Turbopack builds and development servers are not supported.

## Install the adapter

Install i18n-works and the Next.js configuration adapter:

```sh
npm install i18n-works @i18n-works/framework-next
```

The adapter requires Next.js 15 or later and Node.js 22.18 or later.

## Configure Next.js

Wrap the existing Next.js config with `withI18nWorks()`:

```js title="next.config.mjs"
import { withI18nWorks } from "@i18n-works/framework-next";

export default withI18nWorks({
  reactStrictMode: true,
});
```

For an existing `webpack` hook, the adapter calls it first and adds the i18n-works plugin afterward:

```js title="next.config.mjs"
export default withI18nWorks({
  webpack(config, context) {
    // Existing webpack customization.
    return config;
  },
});
```

## Run webpack explicitly

Next.js 16 may select Turbopack by default. Use the webpack flags on build and development commands:

```sh
next dev --webpack
next build --webpack
```

Add these commands to `package.json`:

```json title="package.json"
{
  "scripts": {
    "dev": "next dev --webpack",
    "build": "next build --webpack",
    "build:de": "I18N_WORKS_LOCALE=de next build --webpack"
  }
}
```

## Create the options file

Create `i18n-works.config.js` at the project root:

```js title="i18n-works.config.js"
export default {
  locales: ["en", "de"],
  sourceLocale: "en",
  include: ["app/**/*.{ts,tsx,js,jsx}", "pages/**/*.{ts,tsx,js,jsx}"],
  delivery: "build",
  failOnMissingProvider: false,
};
```

Set `failOnMissingProvider: false` for a repository that already commits translations. With a provider, follow [Choosing a provider](../../../providers/choosing-a-provider/) and configure its API key in the environment.

## Use t() in App Router or Pages Router code

```tsx title="app/page.tsx"
import { t, tt } from "virtual:i18n-works";

export default function Home() {
  return (
    <main>
      <h1>{t("Welcome to Next.js")}</h1>
      <p>{tt("{count} files", { count: 3 })}</p>
    </main>
  );
}
```

Server Components, Client Components and Pages Router modules are ordinary TSX or JSX sources. Keep each call to one string literal.

## Virtual module types

Add a declaration file so TypeScript recognizes `virtual:i18n-works`:

```ts title="i18n-works-virtual.d.ts"
declare module "virtual:i18n-works" {
  export function t(source: string, values?: Record<string, unknown>): string;
  export function tt(source: string, values: Record<string, unknown>, context?: string): string;
}
```

## Runtime delivery

Runtime delivery is not tested for Next.js server rendering. Use the default build delivery unless you deliberately test runtime switching in your own App or Pages Router setup.

## Example

The [Next.js example](https://github.com/rand0mC0d3r/i18n-works/tree/main/examples/framework-next) uses the App Router and commits English and German catalogues, so it builds without API keys.
