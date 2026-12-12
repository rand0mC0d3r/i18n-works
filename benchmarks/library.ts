import { readdir, stat } from "node:fs/promises";
import { cpus, hostname, platform, release, totalmem } from "node:os";
import { join } from "node:path";

import { extractMessages } from "@i18n-works/compiler";
import { reconcile } from "@i18n-works/core";
import type { ExtractedMessage, Registry } from "@i18n-works/core";

import { getBenchmarkProjects } from "./projects.js";
import { makeRuntimeScenarios } from "./runtime.js";

export interface BenchmarkOptions {
  fixtureSize?: number;
  iterations?: number;
  warmup?: number;
}

export interface BenchmarkScenario {
  category: "extraction" | "package" | "registry" | "runtime";
  cpuMedianMs: number;
  fixtureSize: number;
  heapDeltaMedianKb: number;
  iterations: number;
  max: number;
  median: number;
  min: number;
  name: string;
  p95: number;
  project: string;
  rssMedianKb: number;
  unit: "bytes" | "ms";
  warmup: number;
}

export interface BenchmarkReport {
  generatedAt: string;
  machine: {
    cpu: string;
    cpuCount: number;
    hostname: string;
    memoryBytes: number;
    platform: NodeJS.Platform;
    release: string;
  };
  projects: Awaited<ReturnType<typeof getBenchmarkProjects>>;
  runtime: { bun: null | string; node: string };
  scenarios: BenchmarkScenario[];
}

interface RunResult {
  cpu: number;
  heapDelta: number;
  rss: number;
  wall: number;
}

function median(values: number[]): number {
  const sorted = [...values].toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function percentile(values: number[], fraction: number): number {
  const sorted = [...values].toSorted((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))];
}

async function timedRun(run: () => unknown): Promise<RunResult> {
  if ("gc" in globalThis && typeof globalThis.gc === "function") globalThis.gc();
  const beforeHeap = process.memoryUsage().heapUsed;
  const beforeRss = process.memoryUsage().rss;
  const beforeCpu = process.cpuUsage();
  const start = process.hrtime.bigint();
  await run();
  const cpuUsage = process.cpuUsage(beforeCpu);
  return {
    cpu: (cpuUsage.user + cpuUsage.system) / 1000,
    heapDelta: (process.memoryUsage().heapUsed - beforeHeap) / 1024,
    rss: (process.memoryUsage().rss - beforeRss) / 1024,
    wall: Number(process.hrtime.bigint() - start) / 1_000_000,
  };
}

async function scenario(
  name: string,
  project: string,
  category: BenchmarkScenario["category"],
  run: () => unknown,
  options: Required<Pick<BenchmarkOptions, "fixtureSize" | "iterations" | "warmup">>,
): Promise<BenchmarkScenario> {
  for (let index = 0; index < options.warmup; index++) await run();
  const runs: RunResult[] = [];
  for (let index = 0; index < options.iterations; index++) runs.push(await timedRun(run));
  const walls = runs.map((entry) => entry.wall);
  return {
    category,
    cpuMedianMs: median(runs.map((entry) => entry.cpu)),
    fixtureSize: options.fixtureSize,
    heapDeltaMedianKb: median(runs.map((entry) => entry.heapDelta)),
    iterations: options.iterations,
    max: walls.reduce((highest, value) => Math.max(highest, value), 0),
    median: median(walls),
    min: walls.reduce((lowest, value) => Math.min(lowest, value), Infinity),
    name,
    p95: percentile(walls, 0.95),
    project,
    rssMedianKb: median(runs.map((entry) => entry.rss)),
    unit: "ms",
    warmup: options.warmup,
  };
}

function makeSource(messageCount: number): string {
  const calls = Array.from(
    { length: messageCount },
    (_, index) => `t("Benchmark message ${index}", { name: "Ada", count: ${index} });`,
  ).join("\n");
  return `import { t } from "virtual:i18n-works";\n${calls}`;
}

function makeRegistry(messageCount: number): Registry {
  const entries: Registry["entries"] = {};
  const now = new Date(0).toISOString();
  for (let index = 0; index < messageCount; index++) {
    const id = `msg_${index.toString().padStart(5, "0")}`;
    entries[id] = {
      component: "Benchmark",
      fingerprint: `fp_${index}`,
      firstSeen: now,
      id,
      lastSeen: now,
      location: `Benchmark.tsx:${index + 2}`,
      source: `Benchmark message ${index}`,
      status: "active",
    };
  }
  return { costs: {}, entries, version: 1 };
}

function makeMessages(messageCount: number): ExtractedMessage[] {
  return Array.from({ length: messageCount }, (_, index) => ({
    component: "Benchmark",
    end: 0,
    file: "Benchmark.tsx",
    fingerprint: `fp_${index}`,
    source: `Benchmark message ${index}`,
    start: index + 2,
  }));
}

export async function directoryBytes(directory: string): Promise<number> {
  let total = 0;
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
    throw error;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      total += await directoryBytes(path);
    } else if (entry.isFile()) total += (await stat(path)).size;
  }
  return total;
}

async function installedPackageBytes(root: string, packageName: string): Promise<number> {
  try {
    return await directoryBytes(join(root, "node_modules", packageName));
  } catch {
    return 0;
  }
}

async function makePackageScenarios(root: string, fixtureSize: number): Promise<BenchmarkScenario[]> {
  const sizes = [
    ["i18n-works", await directoryBytes(join(root, "dist"))],
    ["i18next", await installedPackageBytes(root, "i18next")],
    ["react-intl", await installedPackageBytes(root, "react-intl")],
    ["vue-i18n", await installedPackageBytes(root, "vue-i18n")],
    ["Lingui", await installedPackageBytes(root, "@lingui/core")],
    ["next-intl", await installedPackageBytes(root, "next-intl")],
    ["Paraglide JS", await installedPackageBytes(root, "@inlang/paraglide-js")],
  ] as const;
  return sizes.map(([project, bytes]) => ({
    category: "package",
    cpuMedianMs: 0,
    fixtureSize,
    heapDeltaMedianKb: 0,
    iterations: 1,
    max: bytes,
    median: bytes,
    min: bytes,
    name: "installed package directory",
    p95: bytes,
    project,
    rssMedianKb: 0,
    unit: "bytes",
    warmup: 0,
  }));
}

export async function runBenchmarkLibrary(options: BenchmarkOptions = {}): Promise<BenchmarkReport> {
  const root = process.cwd();
  const normalized = {
    fixtureSize: options.fixtureSize ?? 5000,
    iterations: options.iterations ?? 10,
    warmup: options.warmup ?? 3,
  };
  const source = makeSource(normalized.fixtureSize);
  const scenarios: BenchmarkScenario[] = [
    await scenario(
      "source extraction",
      "i18n-works",
      "extraction",
      () => extractMessages(source, "Benchmark.tsx"),
      normalized,
    ),
    await scenario(
      "registry reconciliation",
      "i18n-works",
      "registry",
      () => reconcile(makeRegistry(normalized.fixtureSize), makeMessages(normalized.fixtureSize)),
      normalized,
    ),
  ];
  scenarios.push(
    ...(await makeRuntimeScenarios(normalized)),
    ...(await makePackageScenarios(root, normalized.fixtureSize)),
  );

  const cpu = cpus();
  return {
    generatedAt: new Date().toISOString(),
    machine: {
      cpu: cpu[0]?.model ?? "unknown",
      cpuCount: cpu.length,
      hostname: hostname(),
      memoryBytes: totalmem(),
      platform: platform(),
      release: release(),
    },
    projects: await getBenchmarkProjects(root),
    runtime: {
      bun: typeof process.versions.bun === "string" ? process.versions.bun : null,
      node: process.versions.node,
    },
    scenarios,
  };
}
