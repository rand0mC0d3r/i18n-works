# @i18n-works/providers

Anthropic, Gemini, OpenAI-compatible and fallback AI translation providers for [i18n-works](https://github.com/rand0mC0d3r/i18n-works).

Most projects do not need to install this package directly. Install [`i18n-works`](https://www.npmjs.com/package/i18n-works), which re-exports the provider classes and preset helpers.

```sh
npm install @i18n-works/providers
```

## Exports

```ts
import {
  AnthropicProvider,
  FallbackProvider,
  GeminiProvider,
  hosted,
  HostedService,
  local,
  LocalService,
  OpenAICompatibleProvider,
  resolveProvider,
} from "@i18n-works/providers";
```

- `hosted(HostedService.X, apiKey, model?)`: preset helper for hosted providers (returns `undefined` when the key is missing).
- `local(LocalService.X, model, baseURL?)`: preset helper for keyless local OpenAI-compatible runtimes (Ollama, LM Studio, llama.cpp, vLLM, LocalAI, Docker Model Runner).
- `AnthropicProvider`, `GeminiProvider`, `OpenAICompatibleProvider`, `FallbackProvider`: direct provider classes with batching, retries and timeouts.

Keep the version the same as `i18n-works` in the same project. All `@i18n-works/*` packages are released together. See [Choosing a provider](https://www.i18n-works.com/providers/choosing-a-provider/).
