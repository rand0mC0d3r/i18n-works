import { describe, expect, it } from "vitest";

import { NO_COSTS, summarizeCosts } from "../../src/cli/browse-costs.js";
import type { CallCost } from "../../src/types.js";

const call = (overrides: Partial<CallCost>): CallCost => ({
  at: "2026-11-03T10:00:00.000Z",
  cost: 0.001,
  id: "call",
  ids: ["a"],
  inputTokens: 100,
  locale: "de",
  model: "gpt-4o",
  outputTokens: 20,
  provider: "openai",
  sourceLocale: "en",
  ...overrides,
});

describe("summarizeCosts", () => {
  it("totals the calls, tokens and cost, and counts the calls without a price as unpriced", () => {
    const summary = summarizeCosts([
      call({ cost: 0.5, id: "1", inputTokens: 100, outputTokens: 20 }),
      call({ cost: undefined, id: "2", inputTokens: 50, outputTokens: 5 }),
    ]);
    expect(summary.totals).toStrictEqual({ calls: 2, cost: 0.5, inputTokens: 150, outputTokens: 25, unpriced: 1 });
  });

  it("counts missing token counts as zero", () => {
    const summary = summarizeCosts([call({ cost: undefined, inputTokens: undefined, outputTokens: undefined })]);
    expect(summary.totals).toStrictEqual({ calls: 1, cost: 0, inputTokens: 0, outputTokens: 0, unpriced: 1 });
  });

  it("lists the models most expensive first, with ties ordered by name", () => {
    const summary = summarizeCosts([
      call({ cost: 0.1, model: "cheap", provider: "openai" }),
      call({ cost: 0.9, model: "pricey", provider: "anthropic" }),
      call({ cost: 0.2, model: "b-tie", provider: "anthropic" }),
      call({ cost: 0.2, model: "a-tie", provider: "anthropic" }),
    ]);
    expect(summary.models.map((row) => row.label)).toStrictEqual([
      "anthropic pricey",
      "anthropic a-tie",
      "anthropic b-tie",
      "openai cheap",
    ]);
    expect(summary.models[0]?.totals.calls).toBe(1);
  });

  it("groups calls into UTC months, oldest first", () => {
    const summary = summarizeCosts([
      call({ at: "2026-12-01T08:00:00.000Z", id: "1" }),
      call({ at: "2026-11-30T23:59:59.000Z", id: "2" }),
      call({ at: "2026-11-02T00:00:00.000Z", id: "3" }),
    ]);
    expect(summary.months.map((row) => [row.label, row.totals.calls])).toStrictEqual([
      ["2026-11", 2],
      ["2026-12", 1],
    ]);
  });

  it("returns empty tables when no call is recorded", () => {
    expect(summarizeCosts([])).toStrictEqual(NO_COSTS);
    expect(NO_COSTS.totals.calls).toBe(0);
    expect(NO_COSTS.models).toStrictEqual([]);
    expect(NO_COSTS.months).toStrictEqual([]);
  });
});
