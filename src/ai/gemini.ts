import { geminiResponseSchema } from "../schemas.js";
import type { Catalog, TranslateInput } from "../types.js";
import { BatchedProvider, type BatchedProviderOptions } from "./base.js";
import { userContent } from "./prompt.js";

/** Default API endpoint for the Gemini generateContent API. */
const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

/** Options for the Gemini `generateContent` API. */
export interface GeminiOptions extends BatchedProviderOptions {
  apiKey: string;
  model: string;
  /** Overrides the API root, for example to target a proxy. */
  baseURL?: string;
  /** Maximum tokens the model may generate per batch. Default 8192. */
  maxOutputTokens?: number;
}

/**
 * Translates batches through the Gemini `generateContent` API. The system prompt goes in `systemInstruction`, and
 * `responseMimeType` requests JSON output.
 */
export class GeminiProvider extends BatchedProvider<GeminiOptions> {
  protected async request(input: TranslateInput, system: string): Promise<Catalog> {
    return this.complete(input, {
      url: `${this.options.baseURL ?? GEMINI_BASE_URL}/models/${encodeURIComponent(this.options.model)}:generateContent`,
      headers: { "x-goog-api-key": this.options.apiKey },
      body: {
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: userContent(input.messages) }] }],
        generationConfig: {
          responseMimeType: "application/json",
          maxOutputTokens: this.options.maxOutputTokens ?? 8192,
        },
      },
      schema: geminiResponseSchema,
      text: (envelope) => (envelope.candidates[0]?.content?.parts ?? []).map((part) => part.text ?? "").join(""),
      usage: {
        provider: "gemini",
        model: this.options.model,
        tokens: (envelope) => ({
          inputTokens: envelope.usageMetadata?.promptTokenCount ?? undefined,
          outputTokens: envelope.usageMetadata?.candidatesTokenCount ?? undefined,
        }),
      },
    });
  }
}
