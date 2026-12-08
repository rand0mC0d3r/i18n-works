import type { CallCost } from "@i18n-works/core";

import { hints, labelled, plain, screenLine, title, windowAround } from "./browse-layout.js";
import type { ScreenSize, Segment } from "./browse-layout.js";
import type { Paint } from "./browse-style.js";

export interface CostSummary {
  /** One row per provider and model, the most expensive first. */
  models: CostRow[];
  /** One row per UTC month (`YYYY-MM`), oldest first. */
  months: CostRow[];
  totals: CostTotals;
}

/** The totals for one model or one month. */
interface CostRow {
  label: string;
  totals: CostTotals;
}

/** Totals over a set of AI calls. */
interface CostTotals {
  calls: number;
  /** Summed estimated cost in USD, over the calls that have one. */
  cost: number;
  inputTokens: number;
  outputTokens: number;
  /** Calls with no estimated cost: the model has no price, or the provider reported no token counts. */
  unpriced: number;
}

const emptyTotals = (): CostTotals => ({ calls: 0, cost: 0, inputTokens: 0, outputTokens: 0, unpriced: 0 });

function addCall(totals: CostTotals, call: CallCost): void {
  totals.calls += 1;
  totals.inputTokens += call.inputTokens ?? 0;
  totals.outputTokens += call.outputTokens ?? 0;
  if (call.cost === undefined) totals.unpriced += 1;
  else totals.cost += call.cost;
}

function groupBy(calls: CallCost[], keyOf: (call: CallCost) => string): CostRow[] {
  const groups = new Map<string, CostTotals>();
  for (const call of calls) {
    const key = keyOf(call);
    const totals = groups.get(key) ?? emptyTotals();
    addCall(totals, call);
    groups.set(key, totals);
  }
  return [...groups].map(([label, totals]) => ({ label, totals }));
}

/** Totals the recorded AI calls overall, per model and per month. */
export function summarizeCosts(calls: CallCost[]): CostSummary {
  const totals = emptyTotals();
  for (const call of calls) addCall(totals, call);
  return {
    models: groupBy(calls, (call) => `${call.provider} ${call.model}`).toSorted(
      (a, b) => b.totals.cost - a.totals.cost || a.label.localeCompare(b.label),
    ),
    months: groupBy(calls, (call) => call.at.slice(0, 7)).toSorted((a, b) => a.label.localeCompare(b.label)),
    totals,
  };
}

/** The summary of a registry with no recorded calls. */
export const NO_COSTS: CostSummary = summarizeCosts([]);

/** Lines drawn around the costs report: the heading, two rules and the key hints. */
const COSTS_CHROME = 4;
/** Column widths of the cost tables: the calls count, then input and output tokens, right-aligned. */
const COST_CALLS_WIDTH = 8;
const COST_TOKENS_WIDTH = 12;

/** The cost as USD, or `unknown` when no call has a price, with the unpriced calls counted when some do. */
function formatCost(totals: CostTotals): string {
  if (totals.calls === totals.unpriced) return "unknown";
  const cost = `$${totals.cost.toFixed(6)}`;
  return totals.unpriced === 0 ? cost : `${cost} (+${totals.unpriced} unpriced)`;
}

/** A table with one row per model or month, its heading and a blank line after it. */
function costTable(heading: string, labelHeading: string, rows: CostRow[]): Segment[][] {
  const width = Math.max(labelHeading.length, ...rows.map(({ label }) => label.length));
  const header: Segment[] = [
    { role: "hint", text: labelHeading.padEnd(width) },
    { role: "hint", text: "calls".padStart(COST_CALLS_WIDTH) },
    { role: "hint", text: "tokens in".padStart(COST_TOKENS_WIDTH) },
    { role: "hint", text: "tokens out".padStart(COST_TOKENS_WIDTH) },
    { role: "hint", text: " cost" },
  ];
  const line = ({ label, totals }: CostRow): Segment[] => [
    { text: label.padEnd(width) },
    { text: String(totals.calls).padStart(COST_CALLS_WIDTH) },
    { text: String(totals.inputTokens).padStart(COST_TOKENS_WIDTH) },
    { text: String(totals.outputTokens).padStart(COST_TOKENS_WIDTH) },
    { text: ` ${formatCost(totals)}` },
  ];
  return [title(heading), header, ...rows.map(line), []];
}

/** The totals as labelled lines: calls, tokens in and out, and the cost. */
function totalsLines(totals: CostTotals): Segment[][] {
  return [
    title("Totals"),
    labelled("calls", plain(String(totals.calls))),
    labelled("tokens in", plain(String(totals.inputTokens))),
    labelled("tokens out", plain(String(totals.outputTokens))),
    labelled("cost", plain(formatCost(totals))),
    [],
  ];
}

/** Every line of the costs report, or a single hint when no call has been recorded. */
export function costLines(summary: CostSummary): Segment[][] {
  if (summary.totals.calls === 0) {
    return [[{ role: "hint", text: "No AI calls recorded yet. Enable the costs option to record them." }]];
  }
  return [
    ...totalsLines(summary.totals),
    ...costTable("Models", "model", summary.models),
    ...costTable("Months (UTC)", "month", summary.months),
  ];
}

export function renderCosts(row: number, summary: CostSummary, size: ScreenSize, paint: Paint): string {
  const lines = costLines(summary);
  const visible = Math.max(1, size.height - COSTS_CHROME);
  const { end, start } = windowAround(row, lines.length, visible);
  const rule = paint("rule", "─".repeat(size.width));
  return [
    screenLine(
      [
        { role: "title", text: "Costs" },
        { role: "hint", text: "  estimated USD" },
      ],
      size.width,
      paint,
    ),
    rule,
    ...lines.slice(start, end).map((segments) => screenLine(segments, size.width, paint)),
    rule,
    screenLine(
      hints([
        ["↑/↓", " scroll"],
        ["PgUp/PgDn", " page"],
        ["Esc", " languages"],
        ["q", " quit"],
      ]),
      size.width,
      paint,
    ),
  ].join("\n");
}
