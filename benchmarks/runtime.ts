import { formatMessage } from "@i18n-works/runtime";
import { i18n } from "@lingui/core";
import { createInstance } from "i18next";
import { createIntl } from "react-intl";
import { createI18n } from "vue-i18n";

import type { BenchmarkOptions, BenchmarkScenario } from "./library.js";

interface RunResult {
  cpu: number;
  wall: number;
}

function median(values: number[]): number {
  const sorted = [...values].toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

async function scenario(
  project: string,
  run: () => unknown,
  options: Required<Pick<BenchmarkOptions, "fixtureSize" | "iterations" | "warmup">>,
): Promise<BenchmarkScenario> {
  for (let index = 0; index < options.warmup; index++) await run();
  const runs: RunResult[] = [];
  for (let index = 0; index < options.iterations; index++) {
    const before = process.cpuUsage();
    const start = process.hrtime.bigint();
    await run();
    const cpuUsage = process.cpuUsage(before);
    runs.push({
      cpu: (cpuUsage.user + cpuUsage.system) / 1000,
      wall: Number(process.hrtime.bigint() - start) / 1_000_000,
    });
  }
  const walls = runs.map((entry) => entry.wall).toSorted((a, b) => a - b);
  return {
    category: "runtime",
    cpuMedianMs: median(runs.map((entry) => entry.cpu)),
    fixtureSize: options.fixtureSize,
    heapDeltaMedianKb: 0,
    iterations: options.iterations,
    max: walls.at(-1) ?? 0,
    median: median(walls),
    min: walls[0] ?? 0,
    name: "stable hot-set formatting",
    p95: walls[Math.min(walls.length - 1, Math.floor(walls.length * 0.95))] ?? 0,
    project,
    rssMedianKb: 0,
    unit: "ms",
    warmup: options.warmup,
  };
}

async function makeI18nextScenario(
  messages: string[],
  options: Required<Pick<BenchmarkOptions, "fixtureSize" | "iterations" | "warmup">>,
): Promise<BenchmarkScenario> {
  const instance = createInstance();
  await instance.init({
    lng: "en",
    resources: {
      en: {
        translation: Object.fromEntries(messages.map((message, index) => [message, `Translated ${index}: {{name}}`])),
      },
    },
  });
  return scenario(
    "i18next",
    () => {
      for (const message of messages) instance.t(message, { name: "Ada" });
    },
    options,
  );
}

async function makeReactIntlScenario(
  messages: string[],
  options: Required<Pick<BenchmarkOptions, "fixtureSize" | "iterations" | "warmup">>,
): Promise<BenchmarkScenario> {
  const intl = createIntl({
    locale: "en",
    messages: Object.fromEntries(messages.map((message, index) => [message, `Translated ${index}: {name}`])),
  });
  return scenario(
    "react-intl",
    () => {
      for (const message of messages) intl.formatMessage({ id: message }, { name: "Ada" });
    },
    options,
  );
}

async function makeVueI18nScenario(
  messages: string[],
  options: Required<Pick<BenchmarkOptions, "fixtureSize" | "iterations" | "warmup">>,
): Promise<BenchmarkScenario> {
  const intl = createI18n({
    legacy: false,
    locale: "en",
    messages: {
      en: Object.fromEntries(messages.map((message, index) => [message, `Translated ${index}: {name}`])),
    },
  });
  return scenario(
    "vue-i18n",
    () => {
      for (const message of messages) intl.global.t(message, { name: "Ada" });
    },
    options,
  );
}

export async function makeRuntimeScenarios(
  options: Required<Pick<BenchmarkOptions, "fixtureSize" | "iterations" | "warmup">>,
): Promise<BenchmarkScenario[]> {
  const messages = Array.from({ length: 400 }, (_, index) => `Benchmark message ${index}`);
  const i18nWorks = await scenario(
    "i18n-works",
    () => {
      for (const message of messages) formatMessage(message, "en", { count: 5, name: "Ada" });
    },
    options,
  );
  i18n.load("en", Object.fromEntries(messages.map((message, index) => [message, `Translated ${index}: {name}`])));
  i18n.activate("en");
  const lingui = await scenario(
    "Lingui",
    () => {
      for (const message of messages) i18n._(message, { name: "Ada" });
    },
    options,
  );
  return [
    i18nWorks,
    await makeI18nextScenario(messages, options),
    await makeReactIntlScenario(messages, options),
    await makeVueI18nScenario(messages, options),
    lingui,
  ];
}
