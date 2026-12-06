import { afterEach, describe, expect, it, vi } from "vitest";

import { buildCatalogs } from "../src/core/engine.js";
import type { TranslationProvider } from "../src/types.js";
import { baseInput, message } from "./engine.helpers.js";

const reportingProvider = (model: string): TranslationProvider => ({
  translate: vi.fn<TranslationProvider["translate"]>((input) => {
    input.onUsage?.({
      ids: input.messages.map((m) => m.id),
      inputTokens: 1000,
      model,
      outputTokens: 500,
      provider: "openai",
    });
    return Promise.resolve(Object.fromEntries(input.messages.map((m) => [m.id, "Speichern"])));
  }),
});

afterEach(() => vi.restoreAllMocks());

const files = [{ file: "App.tsx", messages: [message(1)] }];

describe("buildCatalogs costs", () => {
  it("records each AI call with its estimated cost when costs is on", async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    const result = await buildCatalogs({
      ...baseInput,
      costs: true,
      files,
      locales: ["de"],
      provider: reportingProvider("gpt-4o-mini"),
    });

    const calls = Object.values(result.registry.costs);
    expect(calls).toHaveLength(1);
    const [call] = calls;
    expect(call.id).toMatch(/^call_[0-9a-f]{16}$/u);
    expect(Number.isNaN(Date.parse(call.at))).toBeFalsy();
    expect(call).toMatchObject({
      cost: 0.00045,
      ids: [result.messages[0].id],
      inputTokens: 1000,
      locale: "de",
      model: "gpt-4o-mini",
      outputTokens: 500,
      provider: "openai",
      sourceLocale: "en",
    });
  });

  it("leaves the cost out of a call whose model has no price", async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    const result = await buildCatalogs({
      ...baseInput,
      costs: true,
      files,
      locales: ["de"],
      provider: reportingProvider("unpriced-model"),
    });

    const [call] = Object.values(result.registry.costs);
    expect(call).toMatchObject({ inputTokens: 1000, model: "unpriced-model", outputTokens: 500 });
    expect(call).not.toHaveProperty("cost");
  });
});

describe("buildCatalogs costs when disabled", () => {
  it("records no calls when costs is off", async () => {
    const result = await buildCatalogs({
      ...baseInput,
      files,
      locales: ["de"],
      provider: reportingProvider("gpt-4o-mini"),
    });

    expect(result.registry.costs).toStrictEqual({});
  });
});
