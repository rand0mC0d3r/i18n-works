import { PartialTranslationError, safeParse, Semaphore } from "@i18n-works/core";
import type {
  Catalog,
  Schema,
  TranslateInput,
  TranslationProvider,
  TranslationRequest,
  UsageReport,
} from "@i18n-works/core";

import { postJson, ProviderError } from "./http.js";
import { systemPrompt } from "./prompt.js";
import { parseCatalog } from "./reply.js";

/** Tuning options shared by every HTTP provider that sends messages in batches. */
export interface BatchedProviderOptions {
  /** Messages sent per request. Smaller batches keep responses within output limits. Default 40. */
  batchSize?: number;
  /** Batches sent in parallel across all locales of one provider instance. Default 4. */
  concurrency?: number;
  /** Extra attempts for network errors, timeouts, 408/409/429/5xx and malformed responses. Default 2. */
  maxRetries?: number;
  /**
   * Base delay before a retry; doubles on each attempt and is jittered. A Retry-After header overrides it (max 60 s).
   * Default 500.
   */
  retryDelayMs?: number;
  /** Abort a single request after this many milliseconds. Default 60000. */
  timeoutMs?: number;
}

/** Everything {@link BatchedProvider.complete} needs to send one batch and read its reply. */
export interface CompletionRequest<E> {
  body: unknown;
  headers: Record<string, string>;
  /** Validates the provider's response envelope. An invalid envelope is treated as an empty reply. */
  schema: Schema<E>;
  /** Extracts the model's text from a valid envelope. */
  text: (envelope: E) => string | undefined;
  url: string;
  usage: UsageSource<E>;
}

/** How a provider describes its reply for cost logging: its family, the model, and the token counts in the envelope. */
interface UsageSource<E> {
  model: string;
  /** Provider family, which keys the price table. */
  provider: UsageReport["provider"];
  /** Configured service name shown in cost logs in place of the family, such as `mistral`. */
  service?: string | undefined;
  tokens: (envelope: E) => Pick<UsageReport, "inputTokens" | "outputTokens">;
}

const sleep = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal?.aborted === true) {
      reject(signal.reason instanceof Error ? signal.reason : new Error("The operation was aborted"));
      return;
    }
    const timer = setTimeout(resolve, ms);
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(signal?.reason instanceof Error ? signal.reason : new Error("The operation was aborted"));
    };
    if (signal !== undefined) signal.addEventListener("abort", onAbort, { once: true });
  });

function normalizePositiveInteger(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? Math.max(1, Math.floor(value)) : fallback;
}

function normalizeNonNegativeInteger(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : fallback;
}

function normalizePositiveNumber(value: number | undefined, fallback: number): number {
  return value !== undefined && Number.isFinite(value) ? Math.max(0, value) : fallback;
}

/**
 * Shared batching, concurrency and retry logic for HTTP translation providers. Subclasses implement one request per
 * batch and return the translations it produced.
 */
export abstract class BatchedProvider<O extends BatchedProviderOptions> implements TranslationProvider {
  // One limiter per provider instance, so concurrent locales share the request budget instead of multiplying it.
  private readonly slots: Semaphore;

  public constructor(protected readonly options: O) {
    this.slots = new Semaphore(normalizePositiveInteger(options.concurrency, 4));
  }

  /**
   * Translates in parallel batches. If every batch fails, the first error is thrown. If only some fail, a
   * PartialTranslationError carries the translations that succeeded.
   */
  public async translate(input: TranslateInput): Promise<Catalog> {
    const batchSize = normalizePositiveInteger(this.options.batchSize, 40);
    const batches: TranslationRequest[][] = [];
    for (let start = 0; start < input.messages.length; start += batchSize)
      batches.push(input.messages.slice(start, start + batchSize));

    const system = systemPrompt(input);
    const settled = await Promise.allSettled(
      batches.map((batch) => this.translateBatch({ ...input, messages: batch }, system)),
    );
    const result: Catalog = {};
    const errors: unknown[] = [];
    let failed = 0;
    let succeeded = 0;
    settled.forEach((outcome, index) => {
      if (outcome.status === "fulfilled") {
        succeeded++;
        Object.assign(result, outcome.value);
      } else {
        errors.push(outcome.reason);
        failed += batches[index].length;
      }
    });
    if (errors.length === 0) return result;
    if (!succeeded) throw errors[0];
    throw new PartialTranslationError(
      `${failed} messages failed to translate: ${(errors[0] as Error).message}`,
      result,
      failed,
    );
  }

  /**
   * Sends one batch and reads its translations from the reply. Usage is reported to `input.onUsage` before the reply is
   * parsed, so a billed reply that turns out unusable still shows up in the cost log.
   */
  protected async complete<E>(input: TranslateInput, request: CompletionRequest<E>): Promise<Catalog> {
    const timeoutMs = normalizePositiveNumber(this.options.timeoutMs, 60_000);
    const response = await postJson(request.url, request.headers, request.body, timeoutMs, input.signal);
    const envelope = safeParse(request.schema, response);
    const { usage } = request;
    input.onUsage?.({
      model: usage.model,
      provider: usage.provider,
      ...(usage.service === undefined ? {} : { service: usage.service }),
      ids: input.messages.map((m) => m.id),
      ...(envelope.ok ? usage.tokens(envelope.value) : {}),
    });
    return parseCatalog(envelope.ok ? request.text(envelope.value) : undefined, input.messages);
  }

  /** Sends one batch to the provider and returns the translations it produced for the requested IDs. */
  protected abstract request(input: TranslateInput, system: string): Promise<Catalog>;

  /**
   * Runs one batch, retrying retryable failures with exponential backoff (`retryDelayMs * 2^attempt`, jittered) up to
   * `maxRetries` extra attempts. Non-retryable errors are rethrown immediately.
   */
  private async translateBatch(input: TranslateInput, system: string): Promise<Catalog> {
    const maxRetries = normalizeNonNegativeInteger(this.options.maxRetries, 2);
    const retryDelayMs = normalizePositiveNumber(this.options.retryDelayMs, 500);
    for (let attempt = 0; ; attempt++) {
      try {
        // The slot is held only while a request is in flight, so a batch waiting out a backoff does not block others.
        return await this.slots.run(() => this.request(input, system));
      } catch (error) {
        if (input.signal?.aborted === true) throw error;
        // Errors thrown by fetch itself (network failure, timeout) are transient and retried.
        const retryable = !(error instanceof ProviderError) || error.retryable;
        if (!retryable || attempt >= maxRetries) throw error;
        // Jitter spreads out parallel batches that failed together; the server's Retry-After wins when given.
        const retryAfterMs = error instanceof ProviderError ? error.retryAfterMs : undefined;
        await sleep(retryAfterMs ?? retryDelayMs * 2 ** attempt * (0.5 + Math.random() / 2), input.signal);
      }
    }
  }
}
