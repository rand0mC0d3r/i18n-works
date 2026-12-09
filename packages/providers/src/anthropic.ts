import { anthropicMessageSchema } from "@i18n-works/core";
import type { Catalog, TranslateInput } from "@i18n-works/core";

import { BatchedProvider } from "./base.js";
import type { BatchedProviderOptions } from "./base.js";
import { userContent } from "./prompt.js";

/** Default API endpoint for the Anthropic Messages API. */
const ANTHROPIC_BASE_URL = "https://api.anthropic.com/v1";
/** Anthropic API version sent in the `anthropic-version` header. */
const ANTHROPIC_VERSION = "2023-06-01";

/** Options for the Anthropic Messages API. */
export interface AnthropicOptions extends BatchedProviderOptions {
  apiKey: string;
  /** Overrides the API root, for example to target a proxy. */
  baseURL?: string;
  /** Maximum tokens the model may generate per batch. Default 8192. */
  maxTokens?: number;
  model: string;
}

/** Translates batches through the Anthropic Messages API. The reply's text blocks are joined before parsing. */
export class AnthropicProvider extends BatchedProvider<AnthropicOptions> {
  protected async request(input: TranslateInput, system: string): Promise<Catalog> {
    return this.complete(input, {
      body: {
        max_tokens: this.options.maxTokens ?? 8192,
        messages: [{ content: userContent(input.messages), role: "user" }],
        model: this.options.model,
        system,
      },
      headers: { "anthropic-version": ANTHROPIC_VERSION, "x-api-key": this.options.apiKey },
      schema: anthropicMessageSchema,
      text: (envelope) =>
        envelope.content
          .filter((block) => block.type === "text")
          .map((block) => block.text ?? "")
          .join(""),
      url: `${this.options.baseURL ?? ANTHROPIC_BASE_URL}/messages`,
      usage: {
        model: this.options.model,
        provider: "anthropic",
        tokens: (envelope) => ({
          inputTokens: envelope.usage?.input_tokens ?? undefined,
          outputTokens: envelope.usage?.output_tokens ?? undefined,
        }),
      },
    });
  }
}
