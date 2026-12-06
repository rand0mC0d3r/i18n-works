import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from "vitest";

import { OpenAICompatibleProvider } from "../src/ai/openai.js";
import type { TranslationRequest } from "../src/types.js";

const request = (id: string, source = "Save"): TranslationRequest => ({ context: "", id, source });

const provider = (extra = {}): OpenAICompatibleProvider =>
  new OpenAICompatibleProvider({ apiKey: "k", model: "m", retryDelayMs: 0, ...extra });
const input = (
  messages: TranslationRequest[],
): { messages: TranslationRequest[]; sourceLocale: string; targetLocale: string } => ({
  messages,
  sourceLocale: "en",
  targetLocale: "de",
});

// Request body sent by OpenAICompatibleProvider; only the fields these tests read.
type ChatRequest = { messages: { content: string }[] };

const chatRequestBody = (init: RequestInit | undefined): ChatRequest =>
  JSON.parse(typeof init?.body === "string" ? init.body : "") as ChatRequest;

const jsonResponse = (content: unknown, status = 200): Response =>
  new Response(
    JSON.stringify({
      choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) } }],
    }),
    { status },
  );

describe("OpenAICompatibleProvider responses", () => {
  let fetchMock: Mock<typeof fetch>;

  beforeEach(() => {
    fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("splits requests into batches of batchSize", async () => {
    fetchMock.mockImplementation((_url, init) => {
      const body = chatRequestBody(init);
      const sent = JSON.parse(body.messages[1].content) as { id: string; text: string }[];
      return Promise.resolve(jsonResponse(Object.fromEntries(sent.map((m) => [m.id, `DE:${m.text}`]))));
    });
    const result = await provider({ batchSize: 2 }).translate(input([request("a"), request("b"), request("c")]));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toStrictEqual({ a: "DE:Save", b: "DE:Save", c: "DE:Save" });
  });

  it("returns partial results instead of throwing when an ID is missing", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ a: "Speichern", b: "   ", unrequested: "x" }));
    const result = await provider().translate(input([request("a"), request("b")]));
    expect(result).toStrictEqual({ a: "Speichern" });
  });

  it("retries a server error and then succeeds", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("busy", { status: 500 }))
      .mockResolvedValueOnce(jsonResponse({ a: "Speichern" }));
    const result = await provider().translate(input([request("a")]));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toStrictEqual({ a: "Speichern" });
  });

  it("retries malformed JSON content", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse("not json")).mockResolvedValueOnce(jsonResponse({ a: "Speichern" }));
    const result = await provider().translate(input([request("a")]));
    expect(result).toStrictEqual({ a: "Speichern" });
  });
});

describe("OpenAICompatibleProvider errors and retries", () => {
  let fetchMock: Mock<typeof fetch>;

  beforeEach(() => {
    fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("does not retry client errors", async () => {
    fetchMock.mockResolvedValue(new Response("bad key", { status: 401 }));
    await expect(provider().translate(input([request("a")]))).rejects.toThrow(/401/u);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not include the response body in the error message", async () => {
    fetchMock.mockResolvedValue(new Response("invalid key sk-test-SECRET echoing the source text", { status: 401 }));
    const error = await provider()
      .translate(input([request("a")]))
      .catch((e: unknown) => e as Error);
    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("Translation API failed (401)");
    expect(error.message).not.toContain("sk-test-SECRET");
  });

  it("honours Retry-After on a rate limit instead of the backoff delay", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("slow down", { headers: { "retry-after": "0" }, status: 429 }))
      .mockResolvedValueOnce(jsonResponse({ a: "Speichern" }));
    const result = await provider({ retryDelayMs: 10_000 }).translate(input([request("a")]));
    expect(result).toStrictEqual({ a: "Speichern" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  }, 2_000);

  it("gives up after maxRetries", async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response("down", { status: 503 })));
    await expect(provider({ maxRetries: 1 }).translate(input([request("a")]))).rejects.toThrow(/503/u);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
