import type { PartialTranslationError, TranslationRequest, UsageReport } from "@i18n-works/core";
import type { Mock } from "vitest";

import { OpenAICompatibleProvider } from "../src/openai.js";

const request = (id: string, source = "Save"): TranslationRequest => ({ context: "", id, source });
const input = (
  messages: TranslationRequest[],
): { messages: TranslationRequest[]; sourceLocale: string; targetLocale: string } => ({
  messages,
  sourceLocale: "en",
  targetLocale: "de",
});

const provider = (extra = {}): OpenAICompatibleProvider =>
  new OpenAICompatibleProvider({ apiKey: "sk-test", model: "gpt-test", retryDelayMs: 0, ...extra });

type ChatBody = {
  messages: { content: string; role: string }[];
  model: string;
  response_format: unknown;
  temperature: number;
};

const chatResponse = (content: string, status = 200): Response =>
  Response.json({ choices: [{ finish_reason: "stop", message: { content, role: "assistant" } }] }, { status });

let fetchMock: Mock<typeof fetch>;

beforeEach(() => {
  fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("OpenAICompatibleProvider requests", () => {
  it("calls chat/completions with the expected headers and body", async () => {
    fetchMock.mockResolvedValue(chatResponse(JSON.stringify({ a: "Speichern" })));
    const result = await provider().translate(input([request("a")]));

    expect(result).toStrictEqual({ a: "Speichern" });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.openai.com/v1/chat/completions");
    const headers = init.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer sk-test");
    expect(headers["x-api-key"]).toBeUndefined();
    const body = JSON.parse(init.body as string) as ChatBody;
    expect(body.model).toBe("gpt-test");
    expect(body.temperature).toBe(0);
    expect(body.response_format).toStrictEqual({ type: "json_object" });
    expect(body.messages[0].role).toBe("system");
    expect(body.messages[0].content).toContain("from en to de");
    expect(body.messages[1].role).toBe("user");
    expect(JSON.parse(body.messages[1].content)).toStrictEqual([{ context: "", id: "a", text: "Save" }]);
  });

  it("sends no Authorization header when no apiKey is set (for example Ollama)", async () => {
    fetchMock.mockResolvedValue(chatResponse(JSON.stringify({ a: "Speichern" })));
    await new OpenAICompatibleProvider({ baseURL: "http://localhost:11434/v1", model: "llama-test" }).translate(
      input([request("a")]),
    );

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://localhost:11434/v1/chat/completions");
    expect((init.headers as Record<string, string>)["Authorization"]).toBeUndefined();
  });
});

describe("OpenAICompatibleProvider project instructions", () => {
  it("appends project instructions to the system prompt", async () => {
    fetchMock.mockResolvedValue(chatResponse(JSON.stringify({ a: "Speichern" })));
    await provider().translate({
      ...input([request("a")]),
      guidance: "Keep brand names unchanged",
      instructions: "Use formal German address",
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as ChatBody;
    expect(body.messages[0].content).toContain("Project-specific instructions:");
    expect(body.messages[0].content).toContain("Use formal German address");
    expect(body.messages[0].content).toContain("Keep brand names unchanged");
  });

  it("ignores blank project guidance", async () => {
    fetchMock.mockResolvedValue(chatResponse(JSON.stringify({ a: "Speichern" })));
    await provider().translate({ ...input([request("a")]), guidance: "  ", instructions: "" });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as ChatBody;
    expect(body.messages[0].content).not.toContain("Project-specific instructions:");
  });
});

describe("OpenAICompatibleProvider auto-plural hints", () => {
  it("marks auto-plural count templates in the provider request", async () => {
    fetchMock.mockResolvedValue(
      chatResponse(
        JSON.stringify({
          a: "{count, plural, =0 {No items} one {# item} other {# items}}",
        }),
      ),
    );
    await provider().translate(input([{ autoPlural: true, context: "Items", id: "a", source: "{count} items" }]));
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as ChatBody;
    expect(body.messages[0].content).toContain("autoPlural");
    expect(JSON.parse(body.messages[1].content)).toStrictEqual([
      { autoPlural: true, context: "Items", id: "a", text: "{count} items" },
    ]);
  });

  it("includes an auto-plural hint in the provider request", async () => {
    fetchMock.mockResolvedValue(
      chatResponse(
        JSON.stringify({
          a: "{count, plural, =0 {Now} one {# second ago} other {# seconds ago}}",
        }),
      ),
    );
    await provider().translate(
      input([
        { autoPlural: true, context: "App", hint: "Use Now when count is 0", id: "a", source: "{count} seconds ago" },
      ]),
    );

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as ChatBody;
    expect(JSON.parse(body.messages[1].content)).toStrictEqual([
      {
        autoPlural: true,
        context: "App",
        hint: "Use Now when count is 0",
        id: "a",
        text: "{count} seconds ago",
      },
    ]);
  });
});

describe("OpenAICompatibleProvider usage reporting", () => {
  it("reports the OpenAI provider and token counts to onUsage", async () => {
    const onUsage = vi.fn<(report: UsageReport) => void>();
    fetchMock.mockResolvedValue(
      Response.json(
        {
          choices: [
            { finish_reason: "stop", message: { content: JSON.stringify({ a: "Speichern" }), role: "assistant" } },
          ],
          usage: { completion_tokens: 20, prompt_tokens: 80 },
        },
        { status: 200 },
      ),
    );
    await provider({ baseURL: "https://api.openai.com/v1" }).translate({ ...input([request("a")]), onUsage });

    expect(onUsage).toHaveBeenCalledWith({
      ids: ["a"],
      inputTokens: 80,
      model: "gpt-test",
      outputTokens: 20,
      provider: "openai",
    });
  });

  it("reports a custom endpoint as openai-compatible", async () => {
    const onUsage = vi.fn<(report: UsageReport) => void>();
    fetchMock.mockResolvedValue(chatResponse(JSON.stringify({ a: "Speichern" })));
    await provider({ baseURL: "http://localhost:11434/v1" }).translate({ ...input([request("a")]), onUsage });

    expect(onUsage.mock.calls[0][0]).toMatchObject({ model: "gpt-test", provider: "openai-compatible" });
  });
});

describe("OpenAICompatibleProvider usage and endpoints", () => {
  it("treats a null usage block as unreported token counts", async () => {
    const onUsage = vi.fn<(report: UsageReport) => void>();
    fetchMock.mockResolvedValue(
      Response.json(
        {
          choices: [
            { finish_reason: "stop", message: { content: JSON.stringify({ a: "Speichern" }), role: "assistant" } },
          ],
          usage: null,
        },
        { status: 200 },
      ),
    );
    await provider().translate({ ...input([request("a")]), onUsage });

    const report = onUsage.mock.calls[0][0] as { inputTokens?: number; outputTokens?: number };
    expect(report.inputTokens).toBeUndefined();
    expect(report.outputTokens).toBeUndefined();
  });

  it("uses a custom baseURL", async () => {
    fetchMock.mockResolvedValue(chatResponse(JSON.stringify({ a: "x" })));
    await provider({ baseURL: "https://x.example/v1" }).translate(input([request("a")]));
    expect(fetchMock.mock.calls[0][0]).toBe("https://x.example/v1/chat/completions");
  });

  it("sends a non-plural tauto() hint without the autoPlural flag", async () => {
    fetchMock.mockResolvedValue(chatResponse(JSON.stringify({ a: "Hallo {name}" })));
    await provider().translate(input([{ context: "App", hint: "Be very formal", id: "a", source: "Hello {name}" }]));
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const body = JSON.parse(init.body as string) as ChatBody;
    expect(JSON.parse(body.messages[1].content)).toStrictEqual([
      { context: "App", hint: "Be very formal", id: "a", text: "Hello {name}" },
    ]);
  });
});

describe("OpenAICompatibleProvider retries and failures", () => {
  it("retries a 429 and then succeeds", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response("{}", { status: 429 }))
      .mockResolvedValueOnce(chatResponse(JSON.stringify({ a: "Speichern" })));
    await expect(provider().translate(input([request("a")]))).resolves.toStrictEqual({ a: "Speichern" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not retry an authentication error", async () => {
    fetchMock.mockResolvedValue(new Response("denied", { status: 401 }));
    await expect(provider().translate(input([request("a")]))).rejects.toThrow("Translation API failed (401)");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("returns nothing for an empty choices list", async () => {
    fetchMock.mockResolvedValue(Response.json({ choices: [] }, { status: 200 }));
    await expect(provider({ maxRetries: 0 }).translate(input([request("a")]))).rejects.toThrow("returned no content");
  });

  it("reports usage for a billed reply that fails to parse, before the error is thrown", async () => {
    const onUsage = vi.fn<(report: UsageReport) => void>();
    fetchMock.mockResolvedValue(
      Response.json(
        {
          choices: [{ finish_reason: "stop", message: { content: "Sure! Here you go.", role: "assistant" } }],
          usage: { completion_tokens: 20, prompt_tokens: 80 },
        },
        { status: 200 },
      ),
    );

    await expect(provider({ maxRetries: 0 }).translate({ ...input([request("a")]), onUsage })).rejects.toThrow(
      "invalid JSON",
    );
    expect(onUsage).toHaveBeenCalledWith({
      ids: ["a"],
      inputTokens: 80,
      model: "gpt-test",
      outputTokens: 20,
      provider: "openai",
    });
  });
});

describe("OpenAICompatibleProvider replies and batching", () => {
  it("fails the batch when the reply is not JSON", async () => {
    fetchMock.mockResolvedValue(chatResponse("Sure! Here you go."));
    await expect(provider({ maxRetries: 0 }).translate(input([request("a")]))).rejects.toThrow("invalid JSON");
  });

  it("drops IDs that were not requested and empty translations", async () => {
    fetchMock.mockResolvedValue(chatResponse(JSON.stringify({ a: "Speichern", b: "  ", extra: "x" })));
    await expect(provider().translate(input([request("a"), request("b")]))).resolves.toStrictEqual({ a: "Speichern" });
  });

  it("splits requests into batches and reports partial failures", async () => {
    fetchMock
      .mockResolvedValueOnce(chatResponse(JSON.stringify({ a: "A" })))
      .mockResolvedValueOnce(new Response("denied", { status: 400 }));
    const error = await provider({ batchSize: 1, concurrency: 1, maxRetries: 0 })
      .translate(input([request("a"), request("b")]))
      .catch((error: PartialTranslationError) => error);
    expect(error.name).toBe("PartialTranslationError");
    expect(error.partial).toStrictEqual({ a: "A" });
    expect(error.failed).toBe(1);
  });
});
