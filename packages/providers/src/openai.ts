import { chatCompletionSchema } from "@i18n-works/core";
import type { Catalog, TranslateInput } from "@i18n-works/core";

import { BatchedProvider } from "./base.js";
import type { BatchedProviderOptions } from "./base.js";
import { userContent } from "./prompt.js";

/** Default API endpoint for OpenAI-compatible chat completions. */
const OPENAI_BASE_URL = "https://api.openai.com/v1";

/** Options for an OpenAI or OpenAI-compatible chat completions endpoint. */
export interface OpenAICompatibleOptions extends BatchedProviderOptions {
  /** Sent as a bearer token. Omit it for servers that need no key, such as a local Ollama. */
  apiKey?: string;
  /**
   * API root. Defaults to OpenAI. Point it at any compatible service, for example `http://localhost:11434/v1` for
   * Ollama.
   */
  baseURL?: string | undefined;
  model: string;
  /** Service name shown in cost logs, such as `mistral` or `ollama`. Omit it to log the provider family. */
  service?: string | undefined;
}

/**
 * Translates batches through the `/chat/completions` endpoint. Requests use JSON mode so the reply is a parseable
 * object of translations.
 */
export class OpenAICompatibleProvider extends BatchedProvider<OpenAICompatibleOptions> {
  protected async request(input: TranslateInput, system: string): Promise<Catalog> {
    const { apiKey, baseURL = OPENAI_BASE_URL, model, service } = this.options;
    return this.complete(input, {
      body: {
        messages: [
          { content: system, role: "system" },
          { content: userContent(input.messages), role: "user" },
        ],
        model,
        response_format: { type: "json_object" },
        temperature: 0,
      },
      headers: apiKey !== undefined && apiKey !== "" ? { Authorization: `Bearer ${apiKey}` } : {},
      schema: chatCompletionSchema,
      text: (envelope) => envelope.choices[0].message.content ?? undefined,
      url: `${baseURL}/chat/completions`,
      usage: {
        model,
        provider: baseURL === OPENAI_BASE_URL ? "openai" : "openai-compatible",
        service,
        tokens: (envelope) => ({
          inputTokens: envelope.usage?.prompt_tokens ?? undefined,
          outputTokens: envelope.usage?.completion_tokens ?? undefined,
        }),
      },
    });
  }
}
