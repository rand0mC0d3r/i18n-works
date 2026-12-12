import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { directoryBytes, runBenchmarkLibrary } from "../benchmarks/library.js";

describe("benchmark library", () => {
  it("runs a small report with all comparison projects", async () => {
    const report = await runBenchmarkLibrary({ fixtureSize: 100, iterations: 1, warmup: 0 });

    expect(report.projects.map((project) => project.name)).toContain("i18n-works");
    expect(report.projects.map((project) => project.name)).toContain("i18next");
    expect(report.projects.map((project) => project.name)).toContain("next-intl");
    expect(report.projects.map((project) => project.name)).toContain("Paraglide JS");
    expect(report.scenarios.length).toBeGreaterThanOrEqual(9);
    expect(report.scenarios.every((entry) => entry.iterations >= 1)).toBeTruthy();
  });

  it("returns zero package bytes when dist is missing", async () => {
    const root = await mkdtemp(join(tmpdir(), "i18n-works-benchmark-"));
    try {
      await expect(directoryBytes(join(root, "dist"))).resolves.toBe(0);
    } finally {
      await rm(root, { force: true, recursive: true });
    }
  });
});
