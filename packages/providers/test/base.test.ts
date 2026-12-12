import type { TranslationRequest } from "@i18n-works/core";
import type { Mock } from "vitest";

import { OpenAICompatibleProvider } from "../src/openai.js";

const request = (id: string): TranslationRequest => ({ context: "", id, source: "Save" });
const input = (
  messages: TranslationRequest[],
): { messages: TranslationRequest[]; sourceLocale: string; targetLocale: string } => ({
  messages,
  sourceLocale: "en",
  targetLocale: "de",
});
const provider = (extra = {}): OpenAICompatibleProvider =>
  new OpenAICompatibleProvider({ apiKey: "k", model: "m", retryDelayMs: 0, ...extra });
const chat = (content: unknown): Response =>
  Response.json({ choices: [{ message: { content: JSON.stringify(content) } }] }, { status: 200 });
const rateLimited = (retryAfter?: string): Response =>
  new Response("slow down", { headers: retryAfter === undefined ? {} : { "retry-after": retryAfter }, status: 429 });

let fetchMock: Mock<typeof fetch>;

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("BatchedProvider retries", () => {
  it("retries a network failure thrown by fetch itself", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("fetch failed")).mockResolvedValueOnce(chat({ a: "Speichern" }));
    const result = await provider().translate(input([request("a")]));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toStrictEqual({ a: "Speichern" });
  });

  it("honours a Retry-After given in seconds", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValueOnce(rateLimited("2")).mockResolvedValueOnce(chat({ a: "Speichern" }));
    const pending = provider({ retryDelayMs: 10_000 }).translate(input([request("a")]));
    await vi.advanceTimersByTimeAsync(1999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toStrictEqual({ a: "Speichern" });
  });

  it("honours a Retry-After given as an HTTP date", async () => {
    vi.useFakeTimers();
    const when = new Date(Date.now() + 3000).toUTCString();
    fetchMock.mockResolvedValueOnce(rateLimited(when)).mockResolvedValueOnce(chat({ a: "Speichern" }));
    const pending = provider({ retryDelayMs: 10_000 }).translate(input([request("a")]));
    await vi.advanceTimersByTimeAsync(2000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2000);
    await expect(pending).resolves.toStrictEqual({ a: "Speichern" });
  });

  it("falls back to the backoff delay when Retry-After is not a date or number", async () => {
    fetchMock.mockResolvedValueOnce(rateLimited("soon")).mockResolvedValueOnce(chat({ a: "Speichern" }));
    const result = await provider().translate(input([request("a")]));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toStrictEqual({ a: "Speichern" });
  });

  it("treats a Retry-After date in the past as no delay", async () => {
    const past = new Date(Date.now() - 60_000).toUTCString();
    fetchMock.mockResolvedValueOnce(rateLimited(past)).mockResolvedValueOnce(chat({ a: "Speichern" }));
    const result = await provider().translate(input([request("a")]));
    expect(result).toStrictEqual({ a: "Speichern" });
  });
});

describe("BatchedProvider scheduling and failures", () => {
  it("lets another batch send its request while a rate-limited batch waits to retry", async () => {
    vi.useFakeTimers();
    fetchMock
      .mockResolvedValueOnce(rateLimited("60"))
      .mockResolvedValueOnce(chat({ b: "Löschen" }))
      .mockResolvedValueOnce(chat({ a: "Speichern" }));
    const pending = provider({ batchSize: 1, concurrency: 1 }).translate(input([request("a"), request("b")]));
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(60_000);
    await expect(pending).resolves.toStrictEqual({ a: "Speichern", b: "Löschen" });
  });

  it("caps Retry-After at 60 seconds", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValueOnce(rateLimited("3600")).mockResolvedValueOnce(chat({ a: "Speichern" }));
    const pending = provider().translate(input([request("a")]));
    await vi.advanceTimersByTimeAsync(59_999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toStrictEqual({ a: "Speichern" });
  });
});

describe("BatchedProvider retry cancellation and options", () => {
  it("cancels a pending retry delay", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(rateLimited("60"));
    const controller = new AbortController();
    const pending = provider({ retryDelayMs: 10_000 }).translate({
      ...input([request("a")]),
      signal: controller.signal,
    });
    await vi.advanceTimersByTimeAsync(0);
    controller.abort(new Error("cancelled"));
    await expect(pending).rejects.toThrow("cancelled");
  });

  it("uses an Error reason when an abort has no reason", async () => {
    vi.useFakeTimers();
    fetchMock.mockResolvedValue(rateLimited("60"));
    const controller = new AbortController();
    const pending = provider({ retryDelayMs: 10_000 }).translate({
      ...input([request("a")]),
      signal: controller.signal,
    });
    await vi.advanceTimersByTimeAsync(0);
    controller.abort();
    await expect(pending).rejects.toThrow("operation was aborted");
  });

  it("rejects immediately when the retry signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort(new Error("already cancelled"));
    fetchMock.mockRejectedValueOnce(new DOMException("aborted", "AbortError"));
    await expect(
      provider({ maxRetries: 1 }).translate({
        ...input([request("a")]),
        signal: controller.signal,
      }),
    ).rejects.toThrow("aborted");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("BatchedProvider numeric options", () => {
  it("normalizes non-finite provider numeric options", async () => {
    fetchMock.mockResolvedValueOnce(chat({ a: "Speichern" }));
    const result = await provider({
      batchSize: Number.POSITIVE_INFINITY,
      concurrency: Number.NaN,
      maxRetries: Number.NEGATIVE_INFINITY,
      retryDelayMs: Number.POSITIVE_INFINITY,
      timeoutMs: Number.NaN,
    }).translate(input([request("a")]));
    expect(result).toStrictEqual({ a: "Speichern" });
  });
});

describe("BatchedProvider reply failures", () => {
  it("fails a batch whose reply is a bare number instead of an object", async () => {
    fetchMock.mockResolvedValue(Response.json({ choices: [{ message: { content: "42" } }] }, { status: 200 }));
    await expect(provider({ maxRetries: 0 }).translate(input([request("a")]))).rejects.toThrow("non-object");
  });

  it("gives up on an empty model reply after the retry budget", async () => {
    fetchMock
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: null } }] }, { status: 200 }))
      .mockResolvedValueOnce(Response.json({ choices: [{ message: { content: null } }] }, { status: 200 }));
    await expect(provider({ maxRetries: 1 }).translate(input([request("a")]))).rejects.toThrow("no content");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("still reports usage without token counts when the response envelope fails schema validation", async () => {
    const onUsage = vi.fn<(report: unknown) => void>();
    fetchMock.mockResolvedValueOnce(Response.json({ unexpected: true }, { status: 200 }));
    await expect(provider({ maxRetries: 0 }).translate({ ...input([request("a")]), onUsage })).rejects.toThrow(
      "no content",
    );
    expect(onUsage).toHaveBeenCalledWith({
      ids: ["a"],
      model: "m",
      provider: "openai",
    });
  });
});
