/** Upper bound on how long a `Retry-After` header can delay a retry. */
const MAX_RETRY_AFTER_MS = 60_000;

/**
 * Error raised for failures in a provider's response. `retryable` tells the batch retry loop whether another attempt
 * may succeed; `retryAfterMs` carries the server's Retry-After hint when one was sent.
 */
export class ProviderError extends Error {
  public constructor(
    message: string,
    public readonly retryable: boolean,
    public readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

/** Accepts both forms of Retry-After: delay in seconds, or an HTTP date. Capped at {@link MAX_RETRY_AFTER_MS}. */
function parseRetryAfter(header: null | string, now = Date.now()): number | undefined {
  if (header === null || header === "") return undefined;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.min(Math.max(seconds, 0) * 1000, MAX_RETRY_AFTER_MS);
  const date = Date.parse(header);
  if (Number.isNaN(date)) return undefined;
  return Math.min(Math.max(date - now, 0), MAX_RETRY_AFTER_MS);
}

/**
 * Classifies a non-2xx response. The body is not included in the message: provider error payloads can echo credentials
 * or source text into logs.
 */
async function httpError(response: Response): Promise<ProviderError> {
  const retryable =
    response.status === 408 || response.status === 409 || response.status === 429 || response.status >= 500;
  await response.body?.cancel().catch(() => undefined);
  return new ProviderError(
    `Translation API failed (${response.status})`,
    retryable,
    parseRetryAfter(response.headers.get("retry-after")),
  );
}

/**
 * POSTs a JSON body and returns the parsed JSON reply. The request is aborted after `timeoutMs`. Non-2xx replies throw
 * a {@link ProviderError}; network failures and timeouts surface as the fetch error itself.
 */
export async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<unknown> {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const requestSignal = signal === undefined ? timeoutSignal : AbortSignal.any([timeoutSignal, signal]);
  const response = await fetch(url, {
    body: JSON.stringify(body),
    headers: { ...headers, "content-type": "application/json" },
    method: "POST",
    signal: requestSignal,
  });
  if (!response.ok) throw await httpError(response);
  return response.json();
}
