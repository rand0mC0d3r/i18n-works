import type { TranslateInput, TranslationRequest } from "@i18n-works/core";

/**
 * Builds the system instruction that tells the model the locale pair and to reply with a bare JSON ID-to-text object.
 * It depends only on the locales, so one instance serves every batch of a `translate` call.
 */
export function systemPrompt(input: TranslateInput): string {
  const base = `You are a professional software localization engine. Translate UI messages from ${input.sourceLocale} to ${input.targetLocale}. Preserve placeholders exactly. Some messages use ICU MessageFormat, such as {name}, {count, plural, one {# file} other {# files}} or {gender, select, ...}. Keep argument names, the keywords (one, other, select, plural, ...) and the # symbol unchanged, translate only the text inside the branches, and write the plural branches the target language needs. Messages marked "autoPlural" are natural-language count templates: convert their source to valid ICU plural syntax using the count argument, include language-appropriate categories (zero, one, two, few, many, other as needed), and include an explicit =0 branch when natural UI wording is different. A "hint" on an autoPlural message gives free-form source-author guidance for special count-dependent wording or thresholds; apply it naturally in the target language, using exact =N branches when a hint identifies specific counts and normal plural categories for ranges. Preserve {count} semantics and translate only the words inside branches. Respect context and UI conventions. When the source and target locales are the same, the source text is only a seed: rewrite it to apply the hint, keeping its placeholders. Keep the rewrite's length proportional to the seed: a one-word seed gets back one to three words, and a longer seed gets a proportionally longer rewrite, never a paragraph. A "hint" on a message without autoPlural is free-form author context, such as tone or audience; follow it in the wording while keeping every placeholder unchanged. Return ONLY a JSON object mapping message IDs to translated strings. Do not translate product names or code.`;
  const instructions = [input.instructions, input.guidance].filter(
    (value) => value !== undefined && value.trim().length > 0,
  );
  if (instructions.length === 0) return base;
  return `${base} Project-specific instructions: ${instructions.join("\n")}`;
}

/**
 * Serializes messages as a JSON array of `{ id, text, context }` for the user turn of the prompt. `autoPlural` and
 * `hint` are included only when set, so the common case stays short.
 */
export function userContent(messages: TranslationRequest[]): string {
  return JSON.stringify(
    messages.map((m) => ({
      context: m.context,
      id: m.id,
      text: m.source,
      ...(m.autoPlural === true ? { autoPlural: true } : {}),
      ...(m.hint !== undefined && m.hint.length > 0 ? { hint: m.hint } : {}),
    })),
  );
}
