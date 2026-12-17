import { array, literal, number, object, optional, string, union } from "@i18n-works/core";

/** A token count that may be absent or null, as some servers send for usage they do not measure. */
const tokenCount = optional(union(number, literal(null)));

/** Shape of an OpenAI-compatible chat completion response. It must contain at least one choice. */
export const chatCompletionSchema = object({
  choices: array(object({ message: object({ content: optional(union(string, literal(null))) }) }), { nonEmpty: true }),
  usage: optional(union(object({ completion_tokens: tokenCount, prompt_tokens: tokenCount }), literal(null))),
});

/** Shape of an Anthropic Messages API response. Only text blocks carry translations. */
export const anthropicMessageSchema = object({
  content: array(object({ text: optional(string), type: string })),
  usage: optional(union(object({ input_tokens: tokenCount, output_tokens: tokenCount }), literal(null))),
});

/** Shape of a Gemini `generateContent` response. Each candidate's text parts hold the reply. */
export const geminiResponseSchema = object({
  candidates: array(
    object({ content: optional(object({ parts: optional(array(object({ text: optional(string) }))) })) }),
  ),
  usageMetadata: optional(
    union(object({ candidatesTokenCount: tokenCount, promptTokenCount: tokenCount }), literal(null)),
  ),
});

// The model's reply must be a JSON object; individual values are checked per ID by the caller.
/** Validates a model reply as an object keyed by message ID. */
export { record as translationMapSchema } from "@i18n-works/core";
