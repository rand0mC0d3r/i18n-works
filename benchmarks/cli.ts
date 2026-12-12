import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { runBenchmarkLibrary } from "./library.js";
import type { BenchmarkReport, BenchmarkScenario } from "./library.js";

function formatNumber(value: number, digits = 2): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${formatNumber(bytes / 1024 ** index)} ${units[index]}`;
}

export function reportMarkdown(report: BenchmarkReport): string {
  const lines = [
    "# i18n Benchmark Report",
    "",
    `Generated: ${report.generatedAt}`,
    `Machine: ${report.machine.hostname} (${report.machine.cpu}, ${report.machine.cpuCount} CPUs, ${formatBytes(report.machine.memoryBytes)} RAM)`,
    `Runtime: Bun ${report.runtime.bun ?? "not active"} / Node ${report.runtime.node}`,
    "",
    "## Projects",
    "",
    "| Project | Package | Version | Scope | Status |",
    "| --- | --- | --- | --- | --- |",
  ];
  for (const project of report.projects) {
    lines.push(
      `| ${project.name} | \`${project.package}\` | ${project.version ?? "not installed"} | ${project.scope} | ${project.status} |`,
    );
  }
  lines.push(
    "",
    "## Scenarios",
    "",
    "| Category | Project | Scenario | Median | p95 | CPU median | Heap delta median |",
    "| --- | --- | --- | ---: | ---: | ---: | ---: |",
  );
  for (const entry of report.scenarios) {
    const value = entry.unit === "bytes" ? formatBytes(entry.median) : `${formatNumber(entry.median)} ms`;
    const p95 = entry.unit === "bytes" ? formatBytes(entry.p95) : `${formatNumber(entry.p95)} ms`;
    lines.push(
      `| ${entry.category} | ${entry.project} | ${entry.name} | ${value} | ${p95} | ${formatNumber(entry.cpuMedianMs)} ms | ${formatNumber(entry.heapDeltaMedianKb)} KB |`,
    );
  }
  lines.push(
    "",
    "## Comparison notes",
    "",
    "- Times are medians; rerun with at least 10 iterations.",
    "- Package directory sizes are not production bundle sizes.",
    "- next-intl and Paraglide JS require application-specific compilation and are recorded as compare-only.",
    "",
  );
  return lines.join("\n");
}

function printTable(scenarios: BenchmarkScenario[]): void {
  console.log("\nCategory\tProject\tScenario\tMedian\tp95\tCPU median");
  for (const entry of scenarios) {
    const median = entry.unit === "bytes" ? formatBytes(entry.median) : `${formatNumber(entry.median)} ms`;
    const p95 = entry.unit === "bytes" ? formatBytes(entry.p95) : `${formatNumber(entry.p95)} ms`;
    console.log(
      `${entry.category}\t${entry.project}\t${entry.name}\t${median}\t${p95}\t${formatNumber(entry.cpuMedianMs)} ms`,
    );
  }
}

async function ensureDirectory(file: string): Promise<void> {
  await mkdir(dirname(file), { recursive: true });
}

export async function main(args = process.argv.slice(2)): Promise<void> {
  function option(name: string, fallback: number): number {
    const index = args.indexOf(name);
    return index >= 0 ? Number(args[index + 1] ?? fallback) : fallback;
  }
  const iterations = option("--iterations", 10);
  const warmup = option("--warmup", 3);
  const fixtureSize = option("--fixture-size", 5000);
  const jsonOption = args.includes("--json") ? args[args.indexOf("--json") + 1] : "benchmarks/results/latest.json";
  const markdownOption = args.includes("--markdown")
    ? args[args.indexOf("--markdown") + 1]
    : "benchmarks/results/latest.md";
  if (!Number.isInteger(iterations) || iterations < 1) throw new Error("--iterations must be a positive integer");
  if (!Number.isInteger(warmup) || warmup < 0) throw new Error("--warmup must be a non-negative integer");
  if (!Number.isInteger(fixtureSize) || fixtureSize < 1) throw new Error("--fixture-size must be a positive integer");
  const report = await runBenchmarkLibrary({ fixtureSize, iterations, warmup });
  printTable(report.scenarios);
  const jsonPath = join(process.cwd(), jsonOption);
  const markdownPath = join(process.cwd(), markdownOption);
  await ensureDirectory(jsonPath);
  await ensureDirectory(markdownPath);
  await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(markdownPath, reportMarkdown(report));
  console.log(`\nSaved JSON: ${jsonPath}`);
  console.log(`Saved Markdown: ${markdownPath}`);
}
