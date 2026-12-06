import { chatCompletionSchema } from "../schemas.js";
import type { Catalog, TranslateInput } from "../types.js";
import { BatchedProvider, type BatchedProviderOptions } from "./base.js";
import { userContent } from "./prompt.js";

/** Default API endpoint for OpenAI-compatible chat completions. */
const OPENAI_BASE_URL = "https://api.openai.com/v1";

/** Options for an OpenAI or OpenAI-compatible chat completions endpoint. */
export interface OpenAICompatibleOptions extends BatchedProviderOptions {
  /** Sent as a bearer token. Omit it for servers that need no key, such as a local Ollama. */
  apiKey?: string;
  model: string;
  /**
   * API root. Defaults to OpenAI. Point it at any compatible service, for example `http://localhost:11434/v1` for
   * Ollama.
   */
  baseURL?: string | undefined;
  /** Service name shown in cost logs, such as `mistral` or `ollama`. Omit it to log the provider family. */
  service?: string | undefined;
}

/**
 * Translates batches through the `/chat/completions` endpoint. Requests use JSON mode so the reply is a parseable
 * object of translations.
 */
export class OpenAICompatibleProvider extends BatchedProvider<OpenAICompatibleOptions> {
  protected async request(input: TranslateInput, system: string): Promise<Catalog> {
    const { apiKey, model, baseURL = OPENAI_BASE_URL, service } = this.options;
    return this.complete(input, {
      url: `${baseURL}/chat/completions`,
      headers: apiKey !== undefined && apiKey !== "" ? { Authorization: `Bearer ${apiKey}` } : {},
      body: {
        model,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: userContent(input.messages) },
        ],
      },
      schema: chatCompletionSchema,
      text: (envelope) => envelope.choices[0].message.content ?? undefined,
      usage: {
        provider: baseURL === OPENAI_BASE_URL ? "openai" : "openai-compatible",
        model,
        service,
        tokens: (envelope) => ({
          inputTokens: envelope.usage?.prompt_tokens ?? undefined,
          outputTokens: envelope.usage?.completion_tokens ?? undefined,
        }),
      },
    });
  }
}
