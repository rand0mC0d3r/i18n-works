---
title: Built-in provider options
description: Options shared by the three model providers and the options specific to OpenAICompatibleProvider, AnthropicProvider and GeminiProvider.
icon: setting
---

All three model providers send messages in batches, run requests in parallel, time out, and retry. Create them with `new OpenAICompatibleProvider(options)`, `new AnthropicProvider(options)` or `new GeminiProvider(options)`.

Numeric provider settings are normalized: concurrency and batch sizes use positive integers, retry counts use non-negative integers, and delays/timeouts use finite values. Invalid or infinite values use the documented defaults.

## Shared by all three

| Option         | Default    | Description                                                                        |
| -------------- | ---------- | ---------------------------------------------------------------------------------- |
| `model`        | _required_ | Model name sent in each request.                                                   |
| `batchSize`    | `40`       | Messages per request. Smaller batches keep responses within output limits.         |
| `concurrency`  | `4`        | Batches sent in parallel across all locales of this provider instance.             |
| `timeoutMs`    | `60000`    | Milliseconds before a single request is aborted.                                   |
| `maxRetries`   | `2`        | Extra attempts for network errors, timeouts, 408/409/429/5xx and malformed output. |
| `retryDelayMs` | `500`      | First retry delay. Doubles each attempt, with jitter; `Retry-After` overrides it.  |

## OpenAICompatibleProvider

Calls `${baseURL}/chat/completions`.

| Option    | Default                       | Description                                                                                                    |
| --------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `apiKey`  | _optional_                    | Bearer token. Omit for servers that need no key, such as a local Ollama. Read it from an environment variable. |
| `baseURL` | `"https://api.openai.com/v1"` | Base URL of any OpenAI-compatible API.                                                                         |

## AnthropicProvider

Calls the [Anthropic Messages API](https://docs.anthropic.com/en/api/messages) at `${baseURL}/messages`.

| Option      | Default                          | Description                                                                                 |
| ----------- | -------------------------------- | ------------------------------------------------------------------------------------------- |
| `apiKey`    | _required_                       | Anthropic API key, sent as `x-api-key`. Read it from an environment variable.               |
| `baseURL`   | `"https://api.anthropic.com/v1"` | Base URL of the Messages API.                                                               |
| `maxTokens` | `8192`                           | Maximum tokens the model may generate per batch. Lower it only if your model limits output. |

## GeminiProvider

Calls the [Gemini `generateContent` endpoint](https://ai.google.dev/api/generate-content) at `${baseURL}/models/${model}:generateContent` in JSON output mode.

| Option            | Default                                              | Description                                                                                 |
| ----------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `apiKey`          | _required_                                           | Gemini API key, sent as `x-goog-api-key`. Read it from an environment variable.             |
| `baseURL`         | `"https://generativelanguage.googleapis.com/v1beta"` | Base URL of the Gemini API.                                                                 |
| `maxOutputTokens` | `8192`                                               | Maximum tokens the model may generate per batch. Lower it only if your model limits output. |

Example: `new GeminiProvider({ apiKey: env.GEMINI_API_KEY!, model: "gemini-3.5-flash-lite" })`.
