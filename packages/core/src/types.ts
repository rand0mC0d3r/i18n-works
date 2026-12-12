/** One AI request recorded in the registry when cost tracking is on. Stored under `costs`, keyed by its `call_` ID. */
export interface CallCost {
  /** When the request completed, as an ISO timestamp. */
  at: string;
  /** Estimated USD cost. Undefined when the model has no price or the server reported no token counts. */
  cost?: number | undefined;
  id: string;
  /** IDs of the messages sent in this request. */
  ids: string[];
  inputTokens?: number | undefined;
  locale: string;
  model: string;
  outputTokens?: number | undefined;
  provider: string;
  sourceLocale: string;
}
/** Maps message IDs to text. */
export type Catalog = Record<string, string>;
/** A `t("...")` string found in a source file, before it has an ID. */
export interface ExtractedMessage {
  /** True for `tt()`, which asks providers to generate natural-language ICU plural defaults. */
  autoPlural?: boolean | undefined;
  /** Enclosing component name. Used with `fingerprint` to match a message to its registry entry. */
  component: string;
  end: number;
  /** Source file the message was found in. */
  file: string;
  /** Hash of the normalized source, used to match registry entries. */
  fingerprint: string;
  /** Optional static hint passed to providers: count wording for `tt()`, or English context for `tauto()`. */
  hint?: string | undefined;
  /** The source text. */
  source: string;
  /** Character offsets of the `t("...")` call in the file. */
  start: number;
  /** Offset of the values argument in `t("...", values)`. Undefined when the call has no values. */
  valuesStart?: number | undefined;
}
/**
 * Named providers. The services listed in the README have typed keys so editors can suggest them; any other name is
 * accepted through the index signature.
 */
export interface NamedProviders {
  [name: string]: string | TranslationProvider | undefined;
  anthropic?: TranslationProvider | undefined;
  cerebras?: TranslationProvider | undefined;
  deepinfra?: TranslationProvider | undefined;
  deepseek?: TranslationProvider | undefined;
  dockermodelrunner?: TranslationProvider | undefined;
  fireworks?: TranslationProvider | undefined;
  gemini?: TranslationProvider | undefined;
  groq?: TranslationProvider | undefined;
  huggingface?: TranslationProvider | undefined;
  llamacpp?: TranslationProvider | undefined;
  lmstudio?: TranslationProvider | undefined;
  localai?: TranslationProvider | undefined;
  mistral?: TranslationProvider | undefined;
  moonshot?: TranslationProvider | undefined;
  ollama?: TranslationProvider | undefined;
  openai?: TranslationProvider | undefined;
  openrouter?: TranslationProvider | undefined;
  perplexity?: TranslationProvider | undefined;
  primary?: string | undefined;
  sambanova?: TranslationProvider | undefined;
  together?: TranslationProvider | undefined;
  vllm?: TranslationProvider | undefined;
  xai?: TranslationProvider | undefined;
}
/**
 * A single provider, or named providers. In the named form, `primary` picks the provider tried first; the rest are
 * fallbacks in declaration order. Entries set to `undefined` are skipped, so unconfigured providers can stay in the
 * map.
 */
export type ProviderConfig = NamedProviders | TranslationProvider;
/**
 * The persisted `registry.json`: all known messages keyed by ID, and every AI call made with cost tracking on, keyed by
 * its ID. `version` allows a future format change.
 */
export interface Registry {
  costs: Record<string, CallCost>;
  entries: Record<string, RegistryEntry>;
  version: 1;
}
/** One message remembered in the registry. Entries are kept across builds so stable IDs survive edits. */
export type RegistryEntry = Pick<ExtractedMessage, "component" | "fingerprint" | "source"> & {
  autoPlural?: boolean | undefined;
  firstSeen: string;
  hint?: string | undefined;
  id: string;
  lastSeen: string;
  location: string;
  status: "active" | "orphaned";
};
/** A message with the stable ID that the registry assigned to it. */
export type ResolvedMessage = ExtractedMessage & { id: string };
/** One translation call: the locale pair and the messages to translate between them. */
export interface TranslateInput {
  /** Project-wide alias for instructions, used by custom providers that implement their own prompting. */
  guidance?: string | undefined;
  /** Project-wide instructions appended to the provider's translation prompt. */
  instructions?: string | undefined;
  messages: TranslationRequest[];
  /** Called once per AI request that returned translations. Providers that do not report usage never call it. */
  onUsage?: (report: UsageReport) => void;
  /** Cancels requests and retry delays. */
  signal?: AbortSignal | undefined;
  sourceLocale: string;
  targetLocale: string;
}
/**
 * Translates a batch of messages into one target locale. Return a catalogue with a key for each message that was
 * translated. Missing keys are left untranslated. Throw a `PartialTranslationError` to keep the keys already done.
 */
export interface TranslationProvider {
  translate(input: TranslateInput): Promise<Catalog>;
}
/** A message that needs a translation, as sent to a provider. */
export interface TranslationRequest {
  /** Generate language-specific ICU plural branches for this natural-language count template. */
  autoPlural?: boolean | undefined;
  /** Enclosing component name, so providers can pick the right UI wording. */
  context: string;
  /** Optional author hint: special count wording for an auto-plural message, or free-form context otherwise. */
  hint?: string | undefined;
  id: string;
  source: string;
}
/** What one completed AI request used, reported to `onUsage` when cost logging is enabled. */
export interface UsageReport {
  /** IDs of the messages sent in this request. */
  ids: string[];
  /** Undefined when the server did not report token counts. */
  inputTokens?: number | undefined;
  model: string;
  outputTokens?: number | undefined;
  /**
   * Provider family, which keys the price table: `anthropic`, `gemini`, `openai` (api.openai.com) or
   * `openai-compatible`.
   */
  provider: string;
  /** Configured service name, such as `mistral` or `ollama`, shown in cost logs in place of the family when set. */
  service?: string | undefined;
}
