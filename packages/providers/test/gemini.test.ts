import type { PartialTranslationError, TranslationRequest, UsageReport } from "@i18n-works/core";
import type { Mock } from "vitest";

import { GeminiProvider } from "../src/gemini.js";

const request = (id: string, source = "Save"): TranslationRequest => ({ context: "", id, source });
const input = (
  messages: TranslationRequest[],
): { messages: TranslationRequest[]; sourceLocale: string; targetLocale: string } => ({
  messages,
  sourceLocale: "en",
  targetLocale: "de",
});

const provider = (extra = {}): GeminiProvider =>
  new GeminiProvider({ apiKey: "gemini-test-key", model: "gemini-test", retryDelayMs: 0, ...extra });

type GeminiBody = {
  contents: { parts: { text: string }[]; role: string }[];
  generationConfig: unknown;
  systemInstruction: { parts: { text: string }[] };
};

const generateResponse = (text: string, status = 200): Response =>
  Response.json({ candidates: [{ content: { parts: [{ text }], role: "model" }, finishReason: "STOP" }] }, { status });

let fetchMock: Mock<typeof fetch>;

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("GeminiProvider project instructions", () => {
  it("appends guidance to the system instruction", async () => {
    fetchMock.mockResolvedValue(generateResponse(JSON.stringify({ a: "Speichern" })));
    await provider().translate({ ...input([request("a")]), guidance: "Keep brand names unchanged" });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as GeminiBody;
    expect(body.systemInstruction.parts[0].text).toContain("Keep brand names unchanged");
  });
});

describe("GeminiProvider", () => {
  it("calls generateContent with the expected headers and body", async () => {
    fetchMock.mockResolvedValue(generateResponse(JSON.stringify({ a: "Speichern" })));
    const result = await provider({ maxOutputTokens: 1000 }).translate(input([request("a")]));

    expect(result).toStrictEqual({ a: "Speichern" });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent");
    const headers = init.headers as Record<string, string>;
    expect(headers["x-goog-api-key"]).toBe("gemini-test-key");
    expect(headers["Authorization"]).toBeUndefined();
    const body = JSON.parse(init.body as string) as GeminiBody;
    expect(body.systemInstruction.parts[0].text).toContain("from en to de");
    expect(body.contents[0].role).toBe("user");
    expect(JSON.parse(body.contents[0].parts[0].text)).toStrictEqual([{ context: "", id: "a", text: "Save" }]);
    expect(body.generationConfig).toStrictEqual({ maxOutputTokens: 1000, responseMimeType: "application/json" });
  });

  it("reports the Gemini provider and token counts to onUsage", async () => {
    const onUsage = vi.fn<(report: UsageReport) => void>();
    fetchMock.mockResolvedValue(
      Response.json(
        {
          candidates: [
            { content: { parts: [{ text: JSON.stringify({ a: "Speichern" }) }], role: "model" }, finishReason: "STOP" },
          ],
          usageMetadata: { candidatesTokenCount: 40, promptTokenCount: 200 },
        },
        { status: 200 },
      ),
    );
    await provider().translate({ ...input([request("a")]), onUsage });

    expect(onUsage).toHaveBeenCalledWith({
      ids: ["a"],
      inputTokens: 200,
      model: "gemini-test",
      outputTokens: 40,
      provider: "gemini",
    });
  });

  it("uses a custom baseURL", async () => {
    fetchMock.mockResolvedValue(generateResponse(JSON.stringify({ a: "x" })));
    await provider({ baseURL: "https://proxy.example/v1beta" }).translate(input([request("a")]));
    expect(fetchMock.mock.calls[0][0]).toBe("https://proxy.example/v1beta/models/gemini-test:generateContent");
  });
});

describe("GeminiProvider usage metadata", () => {
  it("reports undefined token counts when usageMetadata is absent", async () => {
    const onUsage = vi.fn<(report: UsageReport) => void>();
    fetchMock.mockResolvedValue(generateResponse(JSON.stringify({ a: "Speichern" })));
    await provider().translate({ ...input([request("a")]), onUsage });

    expect(onUsage).toHaveBeenCalledWith({
      ids: ["a"],
      inputTokens: undefined,
      model: "gemini-test",
      outputTokens: undefined,
      provider: "gemini",
    });
  });
});

describe("GeminiProvider response handling", () => {
  it("strips a Markdown code fence around the JSON", async () => {
    fetchMock.mockResolvedValue(generateResponse('```json\n{"a":"Speichern"}\n```'));
    await expect(provider().translate(input([request("a")]))).resolves.toStrictEqual({ a: "Speichern" });
  });

  it("retries a 429 and then succeeds", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("{}", { status: 429 }))
      .mockResolvedValueOnce(generateResponse(JSON.stringify({ a: "Speichern" })));
    await expect(provider().translate(input([request("a")]))).resolves.toStrictEqual({ a: "Speichern" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("fails immediately on a 400 without retrying", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 400 }));
    await expect(provider().translate(input([request("a")]))).rejects.toThrow("Translation API failed (400)");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns nothing for an empty candidate list", async () => {
    fetchMock.mockResolvedValue(Response.json({ candidates: [] }, { status: 200 }));
    await expect(provider({ maxRetries: 0 }).translate(input([request("a")]))).rejects.toThrow("returned no content");
  });

  it("ignores parts that carry no text", async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        candidates: [{ content: { parts: [{ text: '{"a":"Speichern"}' }, { inlineData: {} }], role: "model" } }],
      }),
    );
    await expect(provider().translate(input([request("a")]))).resolves.toStrictEqual({ a: "Speichern" });
  });

  it("treats a candidate without content as an empty reply", async () => {
    fetchMock.mockResolvedValue(Response.json({ candidates: [{ finishReason: "SAFETY" }] }));
    await expect(provider({ maxRetries: 0 }).translate(input([request("a")]))).rejects.toThrow("no content");
  });
});

describe("GeminiProvider batching and partial failures", () => {
  it("joins text across all parts of the first candidate", async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        candidates: [{ content: { parts: [{ text: '{"a":' }, { text: '"Speichern"}' }], role: "model" } }],
      }),
    );
    await expect(provider().translate(input([request("a")]))).resolves.toStrictEqual({ a: "Speichern" });
  });

  it("drops IDs that were not requested and empty translations", async () => {
    fetchMock.mockResolvedValue(generateResponse(JSON.stringify({ a: "Speichern", b: "  ", extra: "x" })));
    await expect(provider().translate(input([request("a"), request("b")]))).resolves.toStrictEqual({ a: "Speichern" });
  });

  it("fails the batch when the reply is not JSON", async () => {
    fetchMock.mockResolvedValue(generateResponse("Sure! Here you go."));
    await expect(provider({ maxRetries: 0 }).translate(input([request("a")]))).rejects.toThrow("invalid JSON");
  });

  it("splits requests into batches and reports partial failures", async () => {
    fetchMock
      .mockResolvedValueOnce(generateResponse(JSON.stringify({ a: "A" })))
      .mockResolvedValueOnce(new Response("{}", { status: 400 }));
    const error = await provider({ batchSize: 1, concurrency: 1, maxRetries: 0 })
      .translate(input([request("a"), request("b")]))
      .catch((error: PartialTranslationError) => error);
    expect(error.name).toBe("PartialTranslationError");
    expect(error.partial).toStrictEqual({ a: "A" });
    expect(error.failed).toBe(1);
  });
});
