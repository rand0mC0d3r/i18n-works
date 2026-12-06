import { describe, expect, it } from "vitest";

import { NO_COSTS, summarizeCosts } from "../../src/cli/browse-costs.js";
import { type BrowseState, NO_INSPECTOR, reduceKey, renderScreen } from "../../src/cli/browse-model.js";
import { plainPaint } from "../../src/cli/browse-style.js";
import { languages, list, press, stripAnsi } from "./browse-model.helpers.js";

const costsState = (row = 0): BrowseState => ({ row, selected: 2, view: "costs" });
const size = { height: 24, width: 80 };
const costs = summarizeCosts([
  {
    at: "2026-11-03T10:00:00.000Z",
    cost: 0.25,
    id: "1",
    ids: ["a"],
    inputTokens: 1000,
    locale: "de",
    model: "gpt-4o",
    outputTokens: 200,
    provider: "openai",
    sourceLocale: "en",
  },
  {
    at: "2026-12-01T10:00:00.000Z",
    cost: undefined,
    id: "2",
    ids: ["b"],
    inputTokens: 500,
    locale: "fr",
    model: "gpt-4o",
    outputTokens: 100,
    provider: "openai",
    sourceLocale: "en",
  },
]);
const pressCosts = (state: BrowseState, name: string): BrowseState | null =>
  reduceKey(state, { name }, languages, "en", false, costs);

describe("costs view", () => {
  it("opens on c from the language list and returns to the same language on escape", () => {
    expect(press(list(2), "c")).toStrictEqual({ row: 0, selected: 2, view: "costs" });
    expect(pressCosts(costsState(4), "escape")).toStrictEqual(list(2));
    expect(pressCosts(costsState(4), "backspace")).toStrictEqual(list(2));
  });

  it("scrolls the report and keeps the row inside its lines", () => {
    expect(pressCosts(costsState(0), "up")).toStrictEqual(costsState(0));
    expect(pressCosts(costsState(0), "down")).toStrictEqual(costsState(1));
    expect(pressCosts(costsState(1), "k")).toStrictEqual(costsState(0));
    expect(pressCosts(costsState(0), "pagedown")).toStrictEqual(costsState(10));
    expect(pressCosts(costsState(10), "pageup")).toStrictEqual(costsState(0));
    expect(pressCosts(costsState(0), "end")).toStrictEqual(costsState(14));
    expect(pressCosts(costsState(14), "down")).toStrictEqual(costsState(14));
    expect(pressCosts(costsState(14), "home")).toStrictEqual(costsState(0));
    expect(pressCosts(costsState(0), "x")).toStrictEqual(costsState(0));
  });

  it("draws the totals, the models and the months, with the cost of unpriced calls counted", () => {
    const text = stripAnsi(
      renderScreen(
        costsState(),
        languages,
        "en",
        size,
        plainPaint,
        NO_INSPECTOR,
        undefined,
        undefined,
        undefined,
        costs,
      ),
    );
    expect(text).toContain("Costs  estimated USD");
    expect(text).toContain("calls      2");
    expect(text).toContain("cost       $0.250000 (+1 unpriced)");
    expect(text).toContain("Models");
    expect(text).toContain("Months (UTC)");
    expect(text).toContain("2026-11");
    expect(text).toContain("2026-12");
    expect(text).toContain("Esc languages");
  });
});

describe("costs view without recorded prices", () => {
  it("says so when no call has been recorded", () => {
    const text = renderScreen(
      costsState(),
      languages,
      "en",
      size,
      plainPaint,
      NO_INSPECTOR,
      undefined,
      undefined,
      undefined,
      NO_COSTS,
    );
    expect(text).toContain("No AI calls recorded yet.");
    expect(text).not.toContain("Totals");
  });

  it("shows the cost as unknown when no call has a price", () => {
    const unpriced = summarizeCosts([
      {
        at: "2026-11-03T10:00:00.000Z",
        id: "1",
        ids: ["a"],
        locale: "de",
        model: "x",
        provider: "openai",
        sourceLocale: "en",
      },
    ]);
    const text = renderScreen(
      costsState(),
      languages,
      "en",
      size,
      plainPaint,
      NO_INSPECTOR,
      undefined,
      undefined,
      undefined,
      unpriced,
    );
    expect(text).toContain("cost       unknown");
  });

  it("advertises the costs view in the language list footer", () => {
    expect(renderScreen(list(0), languages, "en", size)).toContain("c costs");
  });
});
