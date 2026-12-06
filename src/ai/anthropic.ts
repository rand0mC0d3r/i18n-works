import { anthropicMessageSchema } from "../schemas.js";
import type { Catalog, TranslateInput } from "../types.js";
import { BatchedProvider, type BatchedProviderOptions } from "./base.js";
import { userContent } from "./prompt.js";

/** Default API endpoint for the Anthropic Messages API. */
const ANTHROPIC_BASE_URL = "https://api.anthropic.com/v1";
/** Anthropic API version sent in the `anthropic-version` header. */
const ANTHROPIC_VERSION = "2023-06-01";

/** Options for the Anthropic Messages API. */
export interface AnthropicOptions extends BatchedProviderOptions {
  apiKey: string;
  model: string;
  /** Overrides the API root, for example to target a proxy. */
  baseURL?: string;
  /** Maximum tokens the model may generate per batch. Default 8192. */
  maxTokens?: number;
}

/** Translates batches through the Anthropic Messages API. The reply's text blocks are joined before parsing. */
export class AnthropicProvider extends BatchedProvider<AnthropicOptions> {
  protected async request(input: TranslateInput, system: string): Promise<Catalog> {
    return this.complete(input, {
      url: `${this.options.baseURL ?? ANTHROPIC_BASE_URL}/messages`,
      headers: { "x-api-key": this.options.apiKey, "anthropic-version": ANTHROPIC_VERSION },
      body: {
        model: this.options.model,
        max_tokens: this.options.maxTokens ?? 8192,
        system,
        messages: [{ role: "user", content: userContent(input.messages) }],
      },
      schema: anthropicMessageSchema,
      text: (envelope) =>
        envelope.content
          .filter((block) => block.type === "text")
          .map((block) => block.text ?? "")
          .join(""),
      usage: {
        provider: "anthropic",
        model: this.options.model,
        tokens: (envelope) => ({
          inputTokens: envelope.usage?.input_tokens ?? undefined,
          outputTokens: envelope.usage?.output_tokens ?? undefined,
        }),
      },
    });
  }
}
