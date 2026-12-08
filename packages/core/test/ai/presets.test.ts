import type { Mock } from "vitest";

import { AnthropicProvider } from "../../src/ai/anthropic.js";
import { GeminiProvider } from "../../src/ai/gemini.js";
import { OpenAICompatibleProvider } from "../../src/ai/openai.js";
import { hosted, hostedFromEnv, HostedService, local, localFromEnv, LocalService } from "../../src/ai/presets.js";
import type { TranslationRequest, UsageReport } from "../../src/types.js";

const request: TranslationRequest = { context: "", id: "a", source: "Save" };
const input = { messages: [request], sourceLocale: "en", targetLocale: "de" };

/** Narrows an optional provider for tests, failing loudly if the factory returned nothing. */
function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("expected a provider");
  return value;
}
const chatResponse = (): Response =>
  Response.json({
    choices: [{ finish_reason: "stop", message: { content: JSON.stringify({ a: "Speichern" }), role: "assistant" } }],
  });

/** The fetch shape these tests stub. The global type also includes Bun's `preconnect`, which the stub does not need. */
type FetchStub = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

describe("provider presets", () => {
  let fetchMock: Mock<FetchStub>;

  beforeEach(() => {
    fetchMock = vi.fn<FetchStub>(() => Promise.resolve(chatResponse()));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("skips hosted and local services without a key or model", () => {
    expect(hosted(HostedService.Mistral, undefined)).toBeUndefined();
    expect(hosted(HostedService.Gemini, "")).toBeUndefined();
    expect(local(LocalService.Ollama, undefined)).toBeUndefined();
  });

  it("sends hosted requests to the service endpoint with its default model unless overridden", async () => {
    await must(hosted(HostedService.Mistral, "key")).translate(input);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.mistral.ai/v1/chat/completions");
    expect((JSON.parse(init.body as string) as { model: string }).model).toBe("mistral-small-latest");

    fetchMock.mockClear();
    await must(hosted(HostedService.Mistral, "key", "mistral-large-latest")).translate(input);
    expect(
      (JSON.parse((fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string) as { model: string }).model,
    ).toBe("mistral-large-latest");
  });

  it("labels usage with the hosted or local service name", async () => {
    const onUsage = vi.fn<(report: UsageReport) => void>();
    await must(hosted(HostedService.Mistral, "key")).translate({ ...input, onUsage });
    expect(onUsage).toHaveBeenLastCalledWith(
      expect.objectContaining({ provider: "openai-compatible", service: "mistral" }),
    );

    await must(local(LocalService.Ollama, "qwen2.5:7b")).translate({ ...input, onUsage });
    expect(onUsage).toHaveBeenLastCalledWith(
      expect.objectContaining({ provider: "openai-compatible", service: "ollama" }),
    );
  });
});

describe("provider presets for local and hosted services", () => {
  let fetchMock: Mock<FetchStub>;

  beforeEach(() => {
    fetchMock = vi.fn<FetchStub>(() => Promise.resolve(chatResponse()));
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("uses the local runtime's default address, or the given override", async () => {
    await must(local(LocalService.Ollama, "qwen2.5:7b")).translate(input);
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe("http://localhost:11434/v1/chat/completions");

    fetchMock.mockClear();
    await must(local(LocalService.Ollama, "qwen2.5:7b", "http://gpu-box:11434/v1")).translate(input);
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe("http://gpu-box:11434/v1/chat/completions");
  });

  it("returns the provider class for each hosted service", () => {
    expect(hosted(HostedService.Anthropic, "key")).toBeInstanceOf(AnthropicProvider);
    expect(hosted(HostedService.Gemini, "key", "gemini-test")).toBeInstanceOf(GeminiProvider);
    expect(hosted(HostedService.Mistral, "key")).toBeInstanceOf(OpenAICompatibleProvider);
  });

  it("skips hosted services whose key is missing or empty, even with a model", () => {
    expect(hostedFromEnv(HostedService.Mistral, {})).toBeUndefined();
    expect(hostedFromEnv(HostedService.Mistral, { apiKey: "", model: "m" })).toBeUndefined();
  });

  it("uses the hosted model override from the given values", async () => {
    const provider = must(hostedFromEnv(HostedService.Mistral, { apiKey: "key", model: "mistral-large-latest" }));
    await provider.translate(input);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((JSON.parse(init.body as string) as { model: string }).model).toBe("mistral-large-latest");
  });

  it("skips local runtimes without a model and uses the given base URL", async () => {
    expect(localFromEnv(LocalService.Ollama, { baseURL: "http://gpu-box:11434/v1" })).toBeUndefined();

    await must(
      localFromEnv(LocalService.Ollama, { baseURL: "http://gpu-box:11434/v1", model: "qwen2.5:7b" }),
    ).translate(input);
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe("http://gpu-box:11434/v1/chat/completions");
  });
});
