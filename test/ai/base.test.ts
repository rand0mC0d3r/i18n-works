import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from "vitest";

import { OpenAICompatibleProvider } from "../../src/ai/openai.js";
import type { TranslationRequest } from "../../src/types.js";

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
  new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(content) } }] }), { status: 200 });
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
    await vi.advanceTimersByTimeAsync(1_999);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    await expect(pending).resolves.toStrictEqual({ a: "Speichern" });
  });

  it("honours a Retry-After given as an HTTP date", async () => {
    vi.useFakeTimers();
    const when = new Date(Date.now() + 3_000).toUTCString();
    fetchMock.mockResolvedValueOnce(rateLimited(when)).mockResolvedValueOnce(chat({ a: "Speichern" }));
    const pending = provider({ retryDelayMs: 10_000 }).translate(input([request("a")]));
    await vi.advanceTimersByTimeAsync(2_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(2_000);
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

  it("fails a batch whose reply is a bare number instead of an object", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: "42" } }] }), { status: 200 }),
    );
    await expect(provider({ maxRetries: 0 }).translate(input([request("a")]))).rejects.toThrow("non-object");
  });

  it("gives up on an empty model reply after the retry budget", async () => {
    fetchMock.mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify({ choices: [{ message: { content: null } }] }), { status: 200 })),
    );
    await expect(provider({ maxRetries: 1 }).translate(input([request("a")]))).rejects.toThrow("no content");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
