---
title: Overview
description: What i18n-works does, the helpers it exposes, and how the four build phases fit together.
---

**Build/Run-time localization for `t()` strings.** Wrap user-facing copy in `t("...")` imported from `virtual:i18n-works`. The compiler extracts each string, gives it a stable ID, and can translate it with an AI provider. Bonus: `tauto()` and `tpick()` helpers for context-aware and conditional translations.

:::caution[Beta]
Configuration options and `.i18n-works/` file formats are meant to stay stable, but review the [known limitations](../../reference/known-limitations/) before shipping to production. Pin the version while in beta.
:::

## TL;DR

The plugin extracts the strings passed to the exposed functions (like `t()`, `tt()`, `tauto()`, and `tpick()`), assigns stable IDs, and translates them with your chosen AI provider. Use the build or runtime delivery mode to get localized bundles.

- Life is short, write anywhere, from root context to nested components.
- Configure Vite with the plugin in `vite.config.ts`, and put the options in `vite-i18n.config.js`. Add an AI key, configure the target languages and let it happen.
- Wrap your user-facing strings simply with `t()` and that's it.

**Imports** - _Use as needed_:

```ts
import { tpick } from "i18n-works/tools";
import { t, tauto, tt } from "virtual:i18n-works";
```

**t()** - _Write anything user-facing that needs to be localized_:

```ts
t("Hello, world!");
```

**tt()** - _Translate strings with pluralization support. Provide template and count, and optionally a context for the translation_:

```ts
tt("{count} hours", { count: 5 }, "Use 'Many many hours' when count >= 6");
```

**tauto()** - _Translate templates with context-aware instructions_:

```ts
tauto("Hello, {name}!", { name: "cat" }, "Act silly");
tauto("Hello  user!", "Greet a child");
```

**tpick()** - _Like select as devex-sugar, concise conditional translation selection_:

```ts
tpick(
  { role },
  {
    admin: t("Administrator"),
    editor: t("Editor"),
  },
);
```

See [Writing strings](../../how-it-works/writing-strings/) for the details of each helper.

## Features

**Extraction**

- String literals passed to `t("...")` imported from `virtual:i18n-works`. Nothing else is extracted, so JSX text and attributes need `t()` too.

**Identity**

- Opaque, persistent message IDs stored in `.i18n-works/registry.json`
- Moving or renaming files and components does not change IDs
- Removed messages are kept as orphans for 30 days, so their IDs can come back

**Translation**

- Pluggable providers: Anthropic, Gemini, any OpenAI-compatible API (OpenAI, Mistral, Groq, Ollama and [many more](../../providers/choosing-a-provider/))
- Only new or changed messages are sent to the provider
- Source English is always the fallback

**Delivery**

- `build`: one compiled bundle per locale
- `runtime`: one bundle, with locales loaded on demand

## Overview

![Flow from source strings through extract, identify, translate and transform to the delivery bundles](../../../assets/i18n-works/flow.png)

```mermaid
flowchart LR
    src["Your t(#quot;...#quot;) strings"] --> p1["1. Extract"]
    p1 --> p2["2. Identify"]
    reg[("registry.json<br/>message IDs")] <--> p2
    p2 --> p3["3. Translate"]
    cat[("locales/*.json<br/>translations + sources")] <--> p3
    p3 <--> ai["Translation provider"]
    p3 --> p4["4. Transform"]
    p4 --> build["delivery: build<br/>one bundle per locale"]
    p4 --> runtime["delivery: runtime<br/>one bundle + catalogues"]
```

Every build, and every save in the dev server, runs the same four phases. [How it works](../../how-it-works/overview/) follows one component through them.
