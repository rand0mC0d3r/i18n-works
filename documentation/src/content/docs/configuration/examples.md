---
title: Configuration examples
description: Copy-pasteable options files for common setups, from a single hosted provider to multiple providers with fallback, runtime delivery, CI per-locale builds, strict production settings, and a maximal configuration with every option and default.
icon: document
---

Each example is a complete `i18n-works.config.js` (or `.ts`) file. Put it in the project root and adjust it to your project. The options are described in [Plugin options](../plugin-options/). Every example works with any bundler in the [installation guides](../../getting-started/installation/). The examples that use `loadEnv` need Vite. The others read `process.env`, so run them with `node --env-file=.env.local` when you use a bundler other than Vite.

## Single hosted provider

The smallest useful file. It translates into three locales with Claude, and the source text is used as the fallback when a translation is missing.

```js title="i18n-works.config.js"
import { hosted, HostedService } from "i18n-works";

export default {
  locales: ["en", "de", "fr"],
  sourceLocale: "en",
  provider: hosted(HostedService.Anthropic, process.env.ANTHROPIC_API_KEY, "claude-haiku-5-5"),
};
```

`hosted()` returns `undefined` when the key is missing, so the build runs without translations instead of failing. Add `failOnMissingProvider: true` if a missing key should stop the build.

## Several providers with a primary and fallback

Each named entry is optional. Set `PRIMARY_PROVIDER` to choose which one is tried first. Without a `primary`, providers are tried in declaration order. See [Multiple providers and fallback](../../providers/multiple-providers/) for how fallback works.

```js title="i18n-works.config.js"
import { hosted, hostedFromEnv, HostedService, local, LocalService } from "i18n-works";

export default {
  locales: ["en", "de", "fr", "es", "ja"],
  sourceLocale: "en",
  provider: {
    primary: process.env.PRIMARY_PROVIDER || undefined,
    anthropic: hosted(HostedService.Anthropic, process.env.ANTHROPIC_API_KEY, "claude-haiku-5-5"),
    openai: hosted(HostedService.OpenAI, process.env.OPENAI_API_KEY, "gpt-4.1-mini"),
    gemini: hostedFromEnv(HostedService.Gemini, { apiKey: process.env.GEMINI_API_KEY }),
    ollama: local(LocalService.Ollama, process.env.OLLAMA_MODEL, process.env.OLLAMA_BASE_URL),
  },
};
```

A local model is a useful last resort: when hosted providers are rate-limited, the messages they missed move to Ollama. `local()` is only enabled when `OLLAMA_MODEL` is set, so you can keep the entry in every environment.

To use your own provider class, pass an instance directly. Pass `undefined` to skip it. Leave out `primary` here, because a `primary` that is not configured fails the build:

```js title="i18n-works.config.js"
import { AnthropicProvider, GeminiProvider } from "i18n-works";

export default {
  locales: ["en", "de"],
  provider: {
    anthropic: process.env.ANTHROPIC_API_KEY
      ? new AnthropicProvider({ apiKey: process.env.ANTHROPIC_API_KEY, model: "claude-haiku-5-5", maxTokens: 4096 })
      : undefined,
    gemini: process.env.GEMINI_API_KEY
      ? new GeminiProvider({ apiKey: process.env.GEMINI_API_KEY, model: "gemini-3.5-flash-lite" })
      : undefined,
  },
};
```

## Runtime delivery with no provider

Use this when translations are already in the repository and the app should not call a provider. `delivery: "runtime"` ships every locale catalogue in the bundle, and `setLocale()` switches between them in the browser. See [Runtime locale switcher](../../guides/runtime-locale-switcher/).

```js title="i18n-works.config.js"
export default {
  locales: ["en", "de", "fr", "ja"],
  sourceLocale: "en",
  delivery: "runtime",
};
```

## One locale per CI job

With `delivery: "build"`, which is the default, each build compiles a single locale. Set `I18N_WORKS_LOCALE` in each job. The option `locale` wins when both are set, so only set it when the config should always build one locale. See [CI builds](../../guides/ci-builds/) for a full workflow.

```js title="i18n-works.config.js"
import { hosted, HostedService } from "i18n-works";

export default {
  locales: ["en", "de", "fr"],
  sourceLocale: "en",
  delivery: "build",
  provider: hosted(HostedService.Anthropic, process.env.ANTHROPIC_API_KEY, "claude-haiku-5-5"),
};
```

```sh
I18N_WORKS_LOCALE=de npx vite build --outDir dist/de
```

## Choosing which files to scan

`include` and `exclude` are glob patterns, relative to the project root. The default `include` covers `src/**/*.{tsx,jsx,ts,js,svelte,vue,astro}`. Change it when your strings live somewhere else, such as a React Router app that uses `app/`:

```js title="i18n-works.config.js"
export default {
  locales: ["en", "de"],
  include: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
  exclude: ["**/*.test.*", "**/*.stories.*", "**/node_modules/**"],
  directory: ".i18n-works",
};
```

`directory` is where `registry.json` and `locales/` are written. Keep the default unless you have a reason to move them, and commit the folder either way.

## Strict production settings

For a release build where a silent fallback to the source text is a bug. These settings make the build fail when a translation is missing, when two identical strings become ambiguous, or when a provider is not configured:

```js title="i18n-works.config.js"
import { hosted, HostedService } from "i18n-works";

export default {
  locales: ["en", "de", "fr"],
  sourceLocale: "en",
  provider: hosted(HostedService.Anthropic, process.env.ANTHROPIC_API_KEY, "claude-haiku-5-5"),
  failOnMissingProvider: true,
  onAmbiguous: "error",
  validation: true,
  orphanRetentionMinutes: 0,
};
```

- `validation: true` rejects AI output that is unchanged from the source, or far outside its length, and asks for a new translation on the next build.
- `orphanRetentionMinutes: 0` deletes messages that no longer appear in the code on the next build. The default keeps them for 30 days, which is useful when a branch is still in review.

## Debugging and cost tracking

Turn on `debug` while you are tuning prompts, and `costs` to record each AI request in `registry.json`. Both are off by default. Use them in development, not in every CI run, because they add output and write to the registry.

```js title="i18n-works.config.js"
import { hosted, HostedService } from "i18n-works";

export default {
  locales: ["en", "de"],
  provider: hosted(HostedService.OpenAI, process.env.OPENAI_API_KEY, "gpt-4.1-mini"),
  debug: process.env.NODE_ENV !== "production",
  costs: true,
};
```

See [Debugging](../../debugging/) for what the logs show.

## Using locale groups

The `locales` export has ready-made lists by region or organization. Spread a group into the array and add the extra locales you need:

```js title="i18n-works.config.js"
import { locales } from "i18n-works";

export default {
  locales: ["en", ...locales.EUROPE, "ja"],
  sourceLocale: "en",
};
```

## Maximal configuration

Every plugin option in `i18n-works.config.js` together with every built-in provider option, with defaults marked in comments. Options that have a default value are set to that default; options whose default is `undefined` (`provider`, `instructions`, `guidance`) are shown with example values so you can copy the file and delete the keys you do not need.

```js title="i18n-works.config.js"
import { AnthropicProvider, GeminiProvider, local, LocalService, OpenAICompatibleProvider } from "i18n-works";

/** @type {import("i18n-works").I18nWorksOptions} */
export default {
  // Locales and delivery
  locales: ["en", "de", "fr"], // required
  sourceLocale: "en", // default: "en"
  delivery: "build", // default: "build" ("build" | "runtime")
  locale: process.env.I18N_WORKS_LOCALE || undefined, // default: sourceLocale (reads I18N_WORKS_LOCALE when unset; used when delivery is "build")

  // Files and storage
  include: ["src/**/*.{tsx,jsx,ts,js,svelte,vue,astro}"], // default
  exclude: ["**/*.test.*", "**/node_modules/**"], // default
  directory: ".i18n-works", // default: ".i18n-works"

  // Providers and tone
  provider: {
    // default: undefined (no provider; untranslated messages fall back to sourceLocale)
    primary: process.env.PRIMARY_PROVIDER || undefined, // default: undefined (declaration order)
    anthropic: process.env.ANTHROPIC_API_KEY
      ? new AnthropicProvider({
          apiKey: process.env.ANTHROPIC_API_KEY, // required
          model: "claude-haiku-5-5", // required (hosted() default for Anthropic)
          baseURL: "https://api.anthropic.com/v1", // default
          maxTokens: 8192, // default
          batchSize: 40, // default
          concurrency: 4, // default
          timeoutMs: 60000, // default
          maxRetries: 2, // default
          retryDelayMs: 500, // default
        })
      : undefined,
    openai: process.env.OPENAI_API_KEY
      ? new OpenAICompatibleProvider({
          apiKey: process.env.OPENAI_API_KEY, // optional (omit for local servers)
          model: "gpt-4.1-mini", // required (hosted() default for OpenAI)
          baseURL: "https://api.openai.com/v1", // default
          service: undefined, // default: undefined (logs provider family; e.g. "mistral" or "ollama")
          batchSize: 40, // default
          concurrency: 4, // default
          timeoutMs: 60000, // default
          maxRetries: 2, // default
          retryDelayMs: 500, // default
        })
      : undefined,
    gemini: process.env.GEMINI_API_KEY
      ? new GeminiProvider({
          apiKey: process.env.GEMINI_API_KEY, // required
          model: "gemini-3.5-flash-lite", // required (hosted() default for Gemini)
          baseURL: "https://generativelanguage.googleapis.com/v1beta", // default
          maxOutputTokens: 8192, // default
          batchSize: 40, // default
          concurrency: 4, // default
          timeoutMs: 60000, // default
          maxRetries: 2, // default
          retryDelayMs: 500, // default
        })
      : undefined,
    ollama: local(LocalService.Ollama, process.env.OLLAMA_MODEL, process.env.OLLAMA_BASE_URL),
  },
  instructions: "Use formal address and keep button labels concise.", // default: undefined
  guidance: "Never translate the brand name Acme.", // default: undefined (alias for instructions; both are included if set)

  // Checks, concurrency and logs
  failOnMissingProvider: false, // default: false
  onAmbiguous: "warn", // default: "warn" ("warn" | "error")
  orphanRetentionMinutes: 43200, // default: 43200 (30 days; 0 deletes next build, Infinity keeps forever)
  localeConcurrency: 2, // default: 2 (integer >= 1)
  validation: false, // default: false
  debug: false, // default: false
  costs: false, // default: false
};
```

See [Plugin options](../plugin-options/) for every top-level option and [Built-in provider options](../../providers/provider-options/) for every provider setting.

## Next steps

- Start from the [installation guide](../../getting-started/installation/) for your framework or bundler.
- Read [Choosing a provider](../../providers/choosing-a-provider/) for the models and keys each provider needs.
- Read [Custom providers](../../providers/custom-providers/) to plug in a provider that is not built in.
