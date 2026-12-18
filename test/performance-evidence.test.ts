import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { stop } from "esbuild";

import type { PerformanceEvidenceData } from "../scripts/previews/performance-evidence";
import {
  formatBundleSize,
  generatePerformanceEvidenceData,
  performanceEvidenceJsonPath,
  writePerformanceEvidenceData,
} from "../scripts/previews/performance-evidence";

describe("homepage performance evidence snapshot", () => {
  afterAll(async () => {
    await stop();
  });

  it("matches the committed documentation/src/data/performance-evidence.json snapshot", async () => {
    const generated = await generatePerformanceEvidenceData();
    const committed = JSON.parse(await readFile(performanceEvidenceJsonPath(), "utf8")) as PerformanceEvidenceData;
    expect(committed).toStrictEqual(generated);
  });

  it("reports zero client overhead for plain build strings and framework adapters", async () => {
    const data = await generatePerformanceEvidenceData();
    const plain = data.metrics.find((metric) => metric.id === "plain-build");
    expect(plain).toBeDefined();
    expect(plain?.minifiedBytes).toBe(0);
    expect(plain?.gzipBytes).toBe(0);

    expect(data.frameworkAdapters.clientMinifiedBytes).toBe(0);
    expect(data.frameworkAdapters.clientGzipBytes).toBe(0);
    expect(data.frameworkAdapters.adapterPackages).toHaveLength(5);
  });
});

describe("performance evidence metrics and writer", () => {
  it("reports minified and gzip sizes for ICU, auto-plurals, and runtime delivery", async () => {
    const data = await generatePerformanceEvidenceData();
    const byId = Object.fromEntries(data.metrics.map((item) => [item.id, item]));
    for (const id of ["tpick-build", "icu-build", "auto-plural-build", "runtime-delivery"]) {
      const metric = byId[id];
      expect(metric).toBeDefined();
      expect(metric.minifiedBytes).toBeGreaterThan(0);
      expect(metric.gzipBytes).toBeGreaterThan(0);
      expect(metric.gzipBytes).toBeLessThanOrEqual(metric.minifiedBytes);
    }
  });

  it("writes machine-readable JSON to the requested output path", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-perf-"));
    try {
      const outPath = path.join(tempDir, "performance-evidence.json");
      const written = await writePerformanceEvidenceData(outPath);
      const parsed = JSON.parse(await readFile(outPath, "utf8")) as PerformanceEvidenceData;
      expect(parsed).toStrictEqual(written);
    } finally {
      await rm(tempDir, { force: true, recursive: true });
    }
  });

  it("verifies incremental translation sends only changed strings", async () => {
    const data = await generatePerformanceEvidenceData();
    const { coldMessagesSent, incrementalMessagesSent, unchangedProviderCalls } = data.incrementalTranslation;
    expect(unchangedProviderCalls).toBe(0);
    expect(coldMessagesSent).toBeGreaterThan(incrementalMessagesSent);
    expect(incrementalMessagesSent).toBeGreaterThan(0);
  });

  it("formats byte sizes consistently", () => {
    expect(formatBundleSize(0)).toBe("0 B");
    expect(formatBundleSize(504)).toBe("504 B");
    expect(formatBundleSize(1024)).toBe("1.00 KB");
  });
});
