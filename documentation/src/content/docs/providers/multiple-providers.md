---
title: Multiple providers and fallback
description: Use the helper functions to build named provider maps, set a primary provider, and understand how fallback works.
icon: random
---

![Multi-provider per-batch failover flow in i18n-works](../../../assets/i18n-works/provider-fallback.jpg)

## Helpers for named provider maps

Instead of writing `env.X ? new Provider(...) : undefined` for each service, use the helpers exported from the package. Each returns `undefined` when its credentials are missing, so the entry is skipped. They take values, not environment names, so the library still reads no environment variables and never receives the whole `env` object: you pick the keys and pass only those values.

| Helper                                              | Enum                                            | Enabled by                   | Returns                                                              |
| --------------------------------------------------- | ----------------------------------------------- | ---------------------------- | -------------------------------------------------------------------- |
| `hosted(HostedService.X, apiKey, model?)`           | `HostedService` (Anthropic and Gemini included) | `apiKey`                     | `AnthropicProvider`, `GeminiProvider`, or `OpenAICompatibleProvider` |
| `local(LocalService.X, model, baseURL?)`            | `LocalService`                                  | `model` (you have loaded it) | `OpenAICompatibleProvider`                                           |
| `hostedFromEnv(HostedService.X, { apiKey, model })` | `HostedService`                                 | `apiKey`                     | Same as `hosted`                                                     |
| `localFromEnv(LocalService.X, { model, baseURL })`  | `LocalService`                                  | `model`                      | Same as `local`                                                      |

The `*FromEnv` helpers are `hosted` and `local` with the values passed as an object, so you can pass only the variables you read.

```js
import { hosted, hostedFromEnv, HostedService, local, localFromEnv, LocalService } from "i18n-works";
// i18n-works.config.js
import { loadEnv } from "vite";

export default ({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    provider: {
      primary: env.PRIMARY_PROVIDER || undefined,
      mistral: hosted(HostedService.Mistral, env.MISTRAL_API_KEY, env.MISTRAL_MODEL),
      ollama: local(LocalService.Ollama, env.OLLAMA_MODEL, env.OLLAMA_BASE_URL),
      anthropic: hostedFromEnv(HostedService.Anthropic, { apiKey: env.ANTHROPIC_API_KEY, model: env.ANTHROPIC_MODEL }),
      llamacpp: localFromEnv(LocalService.LlamaCpp, { model: env.LLAMACPP_MODEL, baseURL: env.LLAMACPP_BASE_URL }),
    },
  };
};
```

The `model` and `baseURL` arguments override the defaults. Passing `undefined` keeps the default.

## Multiple providers and fallback

Pass `provider` as an object with one entry per provider.

- **`primary`** names the provider tried first. It is never inferred: set it yourself, or leave it out to try providers in declaration order.
- Entries set to `undefined` are skipped, so you can keep every provider in the config and enable each one by its key.

```ts
provider: {
  primary: "anthropic",
  anthropic: env.ANTHROPIC_API_KEY ? new AnthropicProvider({ apiKey: env.ANTHROPIC_API_KEY, model: "claude-haiku-5-5" }) : undefined,
  openai: env.OPENAI_API_KEY ? new OpenAICompatibleProvider({ apiKey: env.OPENAI_API_KEY, model: "gpt-4.1-mini" }) : undefined,
  gemini: env.GEMINI_API_KEY ? new GeminiProvider({ apiKey: env.GEMINI_API_KEY, model: "gemini-3.5-flash-lite" }) : undefined
}
```

### How fallback works

- If the primary fails (for example a bad key, an outage, or rate limits that survive the retries), the messages it did not translate go to the next configured provider, in declaration order.
- Fallback happens per batch. A partial result keeps the translations that came back, and only the missing messages move on.
- The build logs a warning each time it falls back.
- If every provider fails, the locale keeps its previous file, as with a single provider.
- Naming a `primary` that is not configured fails the build with a clear error.
- Passing a single provider instance (`provider: new AnthropicProvider(...)`) still works and needs no map.
