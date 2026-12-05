---
title: Choosing a provider
description: Which AI services i18n-works supports, how to configure them, and the provider requirement for translations.
---

![AI Providers used by the plugin](../../../assets/i18n-works/ai.png)

Every service is either a native API (Anthropic, Gemini), or speaks the OpenAI Chat Completions protocol and is used through `OpenAICompatibleProvider` with a different `baseURL`. The library reads no environment variables itself; the key names below are what the example config uses.

<details>
<summary><strong>All supported services</strong> (key variable, base URL, example model)</summary>

| Service                                  | Class                      | Key variable          | Base URL                                           | Example default model                               |
| ---------------------------------------- | -------------------------- | --------------------- | -------------------------------------------------- | --------------------------------------------------- |
| Anthropic (Claude)                       | `AnthropicProvider`        | `ANTHROPIC_API_KEY`   | `https://api.anthropic.com/v1`                     | `claude-haiku-5-5`                                  |
| Gemini                                   | `GeminiProvider`           | `GEMINI_API_KEY`      | `https://generativelanguage.googleapis.com/v1beta` | `gemini-3.5-flash-lite`                             |
| OpenAI                                   | `OpenAICompatibleProvider` | `OPENAI_API_KEY`      | `https://api.openai.com/v1` (default)              | `gpt-4.1-mini`                                      |
| Mistral                                  | `OpenAICompatibleProvider` | `MISTRAL_API_KEY`     | `https://api.mistral.ai/v1`                        | `mistral-small-latest`                              |
| Groq                                     | `OpenAICompatibleProvider` | `GROQ_API_KEY`        | `https://api.groq.com/openai/v1`                   | `llama-3.3-70b-versatile`                           |
| DeepSeek                                 | `OpenAICompatibleProvider` | `DEEPSEEK_API_KEY`    | `https://api.deepseek.com/v1`                      | `deepseek-chat`                                     |
| OpenRouter                               | `OpenAICompatibleProvider` | `OPENROUTER_API_KEY`  | `https://openrouter.ai/api/v1`                     | `openai/gpt-4.1-mini`                               |
| xAI                                      | `OpenAICompatibleProvider` | `XAI_API_KEY`         | `https://api.x.ai/v1`                              | `grok-3-mini`                                       |
| Cerebras                                 | `OpenAICompatibleProvider` | `CEREBRAS_API_KEY`    | `https://api.cerebras.ai/v1`                       | `llama-3.3-70b`                                     |
| Perplexity                               | `OpenAICompatibleProvider` | `PERPLEXITY_API_KEY`  | `https://api.perplexity.ai`                        | `sonar`                                             |
| Together AI                              | `OpenAICompatibleProvider` | `TOGETHER_API_KEY`    | `https://api.together.xyz/v1`                      | `meta-llama/Llama-3.3-70B-Instruct-Turbo`           |
| Fireworks AI                             | `OpenAICompatibleProvider` | `FIREWORKS_API_KEY`   | `https://api.fireworks.ai/inference/v1`            | `accounts/fireworks/models/llama-v3p3-70b-instruct` |
| Hugging Face                             | `OpenAICompatibleProvider` | `HUGGINGFACE_API_KEY` | `https://router.huggingface.co/v1`                 | `meta-llama/Llama-3.3-70B-Instruct`                 |
| DeepInfra                                | `OpenAICompatibleProvider` | `DEEPINFRA_API_KEY`   | `https://api.deepinfra.com/v1/openai`              | `meta-llama/Meta-Llama-3.1-70B-Instruct`            |
| SambaNova                                | `OpenAICompatibleProvider` | `SAMBANOVA_API_KEY`   | `https://api.sambanova.ai/v1`                      | `Meta-Llama-3.3-70B-Instruct`                       |
| Moonshot (Kimi)                          | `OpenAICompatibleProvider` | `MOONSHOT_API_KEY`    | `https://api.moonshot.ai/v1`                       | `moonshot-v1-8k`                                    |
| Ollama (local, no key)                   | `OpenAICompatibleProvider` | none                  | `http://localhost:11434/v1`                        | none, you must set one                              |
| LM Studio (local, no key)                | `OpenAICompatibleProvider` | none                  | `http://localhost:1234/v1`                         | none, you must set one                              |
| llama.cpp `llama-server` (local, no key) | `OpenAICompatibleProvider` | none                  | `http://localhost:8080/v1`                         | none, you must set one                              |
| vLLM (local, no key)                     | `OpenAICompatibleProvider` | none                  | `http://localhost:8000/v1`                         | none, you must set one                              |
| LocalAI (local, no key)                  | `OpenAICompatibleProvider` | none                  | `http://localhost:8080/v1`                         | none, you must set one                              |
| Docker Model Runner (local, no key)      | `OpenAICompatibleProvider` | none                  | `http://localhost:12434/engines/v1`                | none, you must set one                              |

</details>

- **Model names change often.** The defaults are examples; set `model` to any name the service currently offers.
- **Hosted services** are enabled in the example config only when their key variable is set. `<NAME>_MODEL` also overrides the default model (for example `MISTRAL_MODEL`).
- **Local runtimes** have no key. They are enabled by `<NAME>_MODEL` (the model you have loaded, for example `OLLAMA_MODEL` or `LMSTUDIO_MODEL`), with `<NAME>_BASE_URL` to override the server address (for example `LLAMACPP_BASE_URL`).
- **Keyless servers:** omit `apiKey`. The `Authorization` header is then not sent.
- **Use a model that reliably returns JSON.** Small local models often do not. Malformed replies are retried, then left untranslated.
- The Mistral, Groq, DeepSeek, OpenRouter, xAI, Cerebras, Ollama and other services added after them were checked against their documentation and with stubbed HTTP responses only, not against live services. Local runtimes default to their standard ports, which can differ per install.

```ts
new OpenAICompatibleProvider({
  apiKey: env.GROQ_API_KEY!,
  baseURL: "https://api.groq.com/openai/v1",
  model: "llama-3.3-70b-versatile",
});
new OpenAICompatibleProvider({ baseURL: "http://localhost:11434/v1", model: "qwen2.5:7b" }); // Ollama, no key
```

See [Built-in provider options](../../providers/provider-options/) for the settings each class accepts, and [Multiple providers](../../providers/multiple-providers/) to combine several services with fallback.

## Provider requirement

Translations need a provider. Without one, untranslated messages show the source text; set `failOnMissingProvider: true` to make that a build error.
