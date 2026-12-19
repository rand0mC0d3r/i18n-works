import { PLUGIN_PREFIX } from "./messages.js";
import type { UsageReport } from "./types.js";

type Price = { input: number; output: number };

/**
 * USD per million tokens, by provider family and then model. Prices change, so the estimate is only as current as this
 * table.
 */
const PRICES: Partial<Record<string, Partial<Record<string, Price>>>> = {
  // Haiku 5.5 is priced for prompts up to 100k tokens. Longer prompts cost more, which batches never reach.
  anthropic: {
    "claude-haiku-4-5": { input: 1, output: 5 },
    "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  },
  openai: {
    "gpt-4.1": { input: 2, output: 8 },
    "gpt-4.1-mini": { input: 0.4, output: 1.6 },
    "gpt-4o": { input: 2.5, output: 10 },
    "gpt-4o-mini": { input: 0.15, output: 0.6 },
    "gpt-5-mini": { input: 0.25, output: 2 },
    "gpt-5-nano": { input: 0.05, output: 0.4 },
  },
};

/** Estimated USD cost of one request, or undefined when the model has no price or the token counts are missing. */
export function estimateCost(report: UsageReport): number | undefined {
  const price = PRICES[report.provider]?.[report.model];
  if (price === undefined || report.inputTokens === undefined || report.outputTokens === undefined) return undefined;
  return (report.inputTokens * price.input + report.outputTokens * price.output) / 1_000_000;
}

type Style = "bold" | "cost" | "dim" | "model" | "prefix" | "warn";

const SGR: Record<Style, readonly [on: string, off: string]> = {
  bold: ["1", "22"],
  cost: ["1;32", "22;39"],
  dim: ["2", "22"],
  model: ["35", "39"],
  prefix: ["36", "39"],
  warn: ["1;33", "22;39"],
};

function colorEnabled(): boolean {
  const noColor = process.env["NO_COLOR"];
  return process.stdout.isTTY && (noColor === undefined || noColor === "") && process.env["TERM"] !== "dumb";
}

function createPainter(): (style: Style, text: string) => string {
  if (!colorEnabled()) return (_style, text) => text;
  return (style, text) => {
    const [on, off] = SGR[style];
    return `\u001B[${on}m${text}\u001B[${off}m`;
  };
}

const formatMessages = (count: number): string => `${count} ${count === 1 ? "message" : "messages"}`;

const formatTokens = (count: number): string => count.toLocaleString("en-US");

const costLog = (parts: readonly string[], details?: string): void => {
  const paint = createPainter();
  const sep = paint("dim", " | ");
  const header = `${paint("prefix", `[${PLUGIN_PREFIX} costs]`)} ${paint("dim", new Date().toISOString())}`;
  const line = `${header} ${parts.join(sep)}`;
  console.log(details === undefined ? line : `${line}\n${paint("dim", `  ${details}`)}`);
};

/** Logs translations from a provider that did not report usage, so there is no cost to show. */
export function logUnreportedUsage(sourceLocale: string, locale: string, count: number): void {
  const paint = createPainter();
  costLog([
    paint("bold", `${sourceLocale} -> ${locale}`),
    `${formatMessages(count)} translated`,
    paint("warn", "provider reported no usage"),
    paint("warn", "cost unknown"),
  ]);
}

/** Logs one AI request: the locale pair, the message IDs, the model, the token counts and the estimated cost. */
export function logUsage(sourceLocale: string, locale: string, report: UsageReport): void {
  const paint = createPainter();
  const tokens =
    report.inputTokens === undefined || report.outputTokens === undefined
      ? paint("warn", "tokens not reported")
      : `${formatTokens(report.inputTokens)} in + ${formatTokens(report.outputTokens)} out tokens`;
  const cost = estimateCost(report);
  const price = cost === undefined ? paint("warn", "cost unknown") : paint("cost", `cost $${cost.toFixed(6)}`);
  const model = `${report.service ?? report.provider} ${report.model}`;
  const details = report.ids.length === 0 ? undefined : `ids: ${report.ids.join(", ")}`;
  costLog(
    [
      paint("bold", `${sourceLocale} -> ${locale}`),
      formatMessages(report.ids.length),
      paint("model", model),
      tokens,
      price,
    ],
    details,
  );
}
