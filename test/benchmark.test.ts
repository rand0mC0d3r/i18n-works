import { runBenchmarkLibrary } from "../benchmarks/library.js";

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
});
