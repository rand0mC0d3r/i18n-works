import { safeParse } from "@i18n-works/core";
import type { Catalog, TranslationRequest } from "@i18n-works/core";

import { ProviderError } from "./http.js";
import { translationMapSchema } from "./schemas.js";

/**
 * Parses the model's text reply, which must be a JSON object mapping IDs to strings. Only strings for requested IDs are
 * kept; the caller decides what to do with the rest.
 *
 * A surrounding Markdown code fence is stripped first, because models sometimes add one even when told not to.
 *
 * @throws A retryable {@link ProviderError} when the reply is empty, is not JSON, or is not a JSON object.
 */
export function parseCatalog(content: string | undefined, messages: TranslationRequest[]): Catalog {
  const text = content?.trim().replaceAll(/^```(?:json)?\s*|\s*```$/gu, "");
  if (text === undefined || text === "") throw new ProviderError("Translation provider returned no content", true);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ProviderError("Translation provider returned invalid JSON", true);
  }
  const map = safeParse(translationMapSchema, parsed);
  if (!map.ok) throw new ProviderError("Translation provider returned a non-object", true);
  const requested = new Set(messages.map((m) => m.id));
  const result: Catalog = {};
  for (const [id, value] of Object.entries(map.value)) {
    if (requested.has(id) && typeof value === "string" && value.trim()) result[id] = value;
  }
  return result;
}
