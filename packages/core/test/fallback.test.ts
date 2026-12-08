import type { Mock } from "vitest";

import { FallbackProvider } from "../src/ai/fallback.js";
import { resolveProvider } from "../src/ai/resolve.js";
import { PartialTranslationError } from "../src/errors.js";
import type { Catalog, NamedProviders, TranslationProvider, TranslationRequest } from "../src/types.js";

/** Narrows an optional provider for tests, failing loudly if resolution returned nothing. */
function must<T>(value: T | undefined): T {
  if (value === undefined) throw new Error("expected a provider");
  return value;
}

const messages: TranslationRequest[] = [
  { context: "", id: "a", source: "Save" },
  { context: "", id: "b", source: "Open" },
  { context: "", id: "c", source: "Close" },
];
const input = { messages, sourceLocale: "en", targetLocale: "de" };

type Translate = TranslationProvider["translate"];

function fake(result: () => Promise<Catalog>): { translate: Mock<Translate> } {
  return { translate: vi.fn<Translate>(result) };
}

describe("FallbackProvider", () => {
  it("sends message IDs that match Object.prototype names to the fallback", async () => {
    const requests: TranslationRequest[] = [{ context: "", id: "constructor", source: "Build" }];
    const primary = fake(() => Promise.resolve({}));
    const secondary = fake(() => Promise.resolve({ constructor: "Bauen" }));
    const provider = resolveProvider({ anthropic: primary, openai: secondary, primary: "anthropic" });

    const result = await must(provider).translate({ messages: requests, sourceLocale: "en", targetLocale: "de" });

    expect(secondary.translate).toHaveBeenCalledTimes(1);
    expect(result).toStrictEqual({ constructor: "Bauen" });
  });

  it("uses the primary and never calls the fallback when it succeeds", async () => {
    const primary = fake(() => Promise.resolve({ a: "A", b: "B", c: "C" }));
    const secondary = fake(() => Promise.resolve({}));
    const provider = resolveProvider({ anthropic: primary, openai: secondary, primary: "anthropic" });

    await expect(must(provider).translate(input)).resolves.toStrictEqual({ a: "A", b: "B", c: "C" });
    expect(secondary.translate).not.toHaveBeenCalled();
  });

  it("falls back to the next provider when the primary throws", async () => {
    const onFallback = vi.fn<(message: string) => void>();
    const primary = fake(() => Promise.reject(new Error("401 unauthorized")));
    const secondary = fake(() => Promise.resolve({ a: "A", b: "B", c: "C" }));
    const provider = resolveProvider({ anthropic: primary, openai: secondary, primary: "anthropic" }, onFallback);

    await expect(must(provider).translate(input)).resolves.toStrictEqual({ a: "A", b: "B", c: "C" });
    expect(secondary.translate.mock.calls[0][0].messages).toStrictEqual(messages);
    expect(onFallback).toHaveBeenCalledWith(expect.stringContaining("anthropic failed (401 unauthorized)"));
  });
});

describe("FallbackProvider ordering and error descriptions", () => {
  it("describes a thrown value that is not an Error by its string form", async () => {
    const onFallback = vi.fn<(message: string) => void>();
    // Deliberately a non-Error rejection reason: the fallback message must use its string form.
    // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- the test needs a non-Error reason
    const primary = fake(() => Promise.reject("quota exhausted"));
    const secondary = fake(() => Promise.resolve({ a: "A", b: "B", c: "C" }));
    const provider = resolveProvider({ anthropic: primary, openai: secondary, primary: "anthropic" }, onFallback);

    await must(provider).translate(input);
    expect(onFallback).toHaveBeenCalledWith(expect.stringContaining("anthropic failed (quota exhausted)"));
  });

  it("sends only the missing messages after a partial result", async () => {
    const primary = fake(() => Promise.reject(new PartialTranslationError("1 failed", { a: "A" }, 2)));
    const secondary = fake(() => Promise.resolve({ b: "B", c: "C" }));
    const provider = resolveProvider({ anthropic: primary, openai: secondary, primary: "anthropic" });

    await expect(must(provider).translate(input)).resolves.toStrictEqual({ a: "A", b: "B", c: "C" });
    expect(secondary.translate.mock.calls[0][0].messages.map((m) => m.id)).toStrictEqual(["b", "c"]);
  });

  it("uses the declared order when no primary is set", async () => {
    const first = fake(() => Promise.reject(new Error("down")));
    const second = fake(() => Promise.resolve({ a: "A", b: "B", c: "C" }));
    // Assigned in order: an object literal would be sorted by key, and this test checks the declared order.
    const config: NamedProviders = {};
    config.openai = first;
    config.anthropic = second;
    const provider = resolveProvider(config);

    await expect(must(provider).translate(input)).resolves.toStrictEqual({ a: "A", b: "B", c: "C" });
    expect(first.translate).toHaveBeenCalledOnce();
    expect(second.translate).toHaveBeenCalledOnce();
  });
});

describe("FallbackProvider exhaustion", () => {
  it("rethrows the first error when every provider fails completely", async () => {
    const first = new Error("first");
    const provider = new FallbackProvider([
      { name: "anthropic", provider: fake(() => Promise.reject(first)) },
      { name: "openai", provider: fake(() => Promise.reject(new Error("second"))) },
    ]);

    await expect(provider.translate(input)).rejects.toBe(first);
  });

  it("throws a PartialTranslationError when some messages remain after every provider", async () => {
    const provider = new FallbackProvider([
      { name: "anthropic", provider: fake(() => Promise.resolve({ a: "A" })) },
      { name: "openai", provider: fake(() => Promise.reject(new Error("down"))) },
    ]);

    const error: unknown = await provider.translate(input).catch((error: unknown) => error);
    expect(error).toBeInstanceOf(PartialTranslationError);
    expect((error as PartialTranslationError).partial).toStrictEqual({ a: "A" });
    expect((error as PartialTranslationError).failed).toBe(2);
  });

  it("resolves to an empty catalog without throwing when every provider returns nothing", async () => {
    const provider = new FallbackProvider([
      { name: "anthropic", provider: fake(() => Promise.resolve({})) },
      { name: "openai", provider: fake(() => Promise.resolve({})) },
    ]);

    await expect(provider.translate(input)).resolves.toStrictEqual({});
  });
});

describe("FallbackProvider undefined rejections and skipped messages", () => {
  it("counts a provider that throws undefined as a failure and falls back", async () => {
    const onFallback = vi.fn<(message: string) => void>();
    // Deliberately a non-Error rejection reason: a bare `undefined` must still trigger the fallback.
    // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- the test needs an undefined reason
    const primary = fake(() => Promise.reject(undefined));
    const secondary = fake(() => Promise.resolve({ a: "A", b: "B", c: "C" }));
    const provider = new FallbackProvider(
      [
        { name: "anthropic", provider: primary },
        { name: "openai", provider: secondary },
      ],
      onFallback,
    );

    await expect(provider.translate(input)).resolves.toStrictEqual({ a: "A", b: "B", c: "C" });
    expect(onFallback).toHaveBeenCalledWith(expect.stringContaining("anthropic failed (undefined)"));
  });

  it("reports a provider that silently leaves messages out before sending them on", async () => {
    const onFallback = vi.fn<(message: string) => void>();
    const provider = new FallbackProvider(
      [
        { name: "anthropic", provider: fake(() => Promise.resolve({ a: "A" })) },
        { name: "openai", provider: fake(() => Promise.resolve({ b: "B", c: "C" })) },
      ],
      onFallback,
    );

    await expect(provider.translate(input)).resolves.toStrictEqual({ a: "A", b: "B", c: "C" });
    expect(onFallback).toHaveBeenCalledWith("anthropic left 2 messages untranslated; sending the rest to openai.");
  });
});
