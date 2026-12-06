import { describe, expect, it, type Mock, vi } from "vitest";

import { resolveProvider } from "../../src/ai/resolve.js";
import type { Catalog, TranslationProvider } from "../../src/types.js";

type Translate = TranslationProvider["translate"];

function fake(result: () => Promise<Catalog>): { translate: Mock<Translate> } {
  return { translate: vi.fn<Translate>(result) };
}

describe("resolveProvider", () => {
  it("returns a single provider unchanged", () => {
    const provider = fake(() => Promise.resolve({}));
    expect(resolveProvider(provider)).toBe(provider);
  });

  it("returns undefined when nothing is configured", () => {
    expect(resolveProvider(undefined)).toBeUndefined();
    expect(resolveProvider({ anthropic: undefined, openai: undefined })).toBeUndefined();
  });

  it("returns the only configured provider without wrapping it", () => {
    const anthropic = fake(() => Promise.resolve({}));
    expect(resolveProvider({ anthropic, openai: undefined })).toBe(anthropic);
  });

  it("rejects a primary that is not configured", () => {
    expect(() => resolveProvider({ anthropic: fake(() => Promise.resolve({})), primary: "openai" })).toThrow(
      /primary provider "openai" is not configured/u,
    );
  });

  it("rejects an entry that is not a provider", () => {
    expect(() => resolveProvider({ anthropic: "key" as unknown as TranslationProvider })).toThrow(
      /provider "anthropic" must be/u,
    );
  });
});
