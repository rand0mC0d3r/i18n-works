import { geminiResponseSchema } from "@i18n-works/core";
import type { Catalog, TranslateInput } from "@i18n-works/core";

import { BatchedProvider } from "./base.js";
import type { BatchedProviderOptions } from "./base.js";
import { userContent } from "./prompt.js";

/** Default API endpoint for the Gemini generateContent API. */
const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

/** Options for the Gemini `generateContent` API. */
export interface GeminiOptions extends BatchedProviderOptions {
  apiKey: string;
  /** Overrides the API root, for example to target a proxy. */
  baseURL?: string;
  /** Maximum tokens the model may generate per batch. Default 8192. */
  maxOutputTokens?: number;
  model: string;
}

/**
 * Translates batches through the Gemini `generateContent` API. The system prompt goes in `systemInstruction`, and
 * `responseMimeType` requests JSON output.
 */
export class GeminiProvider extends BatchedProvider<GeminiOptions> {
  protected async request(input: TranslateInput, system: string): Promise<Catalog> {
    return this.complete(input, {
      body: {
        contents: [{ parts: [{ text: userContent(input.messages) }], role: "user" }],
        generationConfig: {
          maxOutputTokens: this.options.maxOutputTokens ?? 8192,
          responseMimeType: "application/json",
        },
        systemInstruction: { parts: [{ text: system }] },
      },
      headers: { "x-goog-api-key": this.options.apiKey },
      schema: geminiResponseSchema,
      text: (envelope) => (envelope.candidates[0]?.content?.parts ?? []).map((part) => part.text ?? "").join(""),
      url: `${this.options.baseURL ?? GEMINI_BASE_URL}/models/${encodeURIComponent(this.options.model)}:generateContent`,
      usage: {
        model: this.options.model,
        provider: "gemini",
        tokens: (envelope) => ({
          inputTokens: envelope.usageMetadata?.promptTokenCount ?? undefined,
          outputTokens: envelope.usageMetadata?.candidatesTokenCount ?? undefined,
        }),
      },
    });
  }
}
