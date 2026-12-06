import { describe, expect, it } from "vitest";

import { computeStats } from "../src/core/stats.js";
import type { Registry, RegistryEntry } from "../src/types.js";

function entry(id: string, overrides: Partial<RegistryEntry> = {}): RegistryEntry {
  return {
    component: "App",
    fingerprint: id,
    firstSeen: "2020-01-01T00:00:00.000Z",
    id,
    lastSeen: "2020-01-01T00:00:00.000Z",
    location: "src/App.tsx:1",
    source: `text ${id}`,
    status: "active",
    ...overrides,
  };
}

const registry: Registry = {
  costs: {},
  entries: {
    a: entry("a", { component: "Header" }),
    b: entry("b", { component: "Header" }),
    c: entry("c", { component: "Footer" }),
    old1: entry("old1", { lastSeen: "2021-01-01T00:00:00.000Z", status: "orphaned" }),
    old2: entry("old2", { lastSeen: "2020-06-01T00:00:00.000Z", status: "orphaned" }),
  },
  version: 1,
};

describe("computeStats registry and orphans", () => {
  it("breaks ties between orphans with the same last-seen time by ID", () => {
    const tied: Registry = {
      costs: {},
      entries: {
        m: entry("m", { lastSeen: "2020-01-01T00:00:00.000Z", status: "orphaned" }),
        z: entry("z", { lastSeen: "2020-01-01T00:00:00.000Z", status: "orphaned" }),
      },
      version: 1,
    };
    expect(computeStats(tied, {}).registry.orphans.map((orphan) => orphan.id)).toStrictEqual(["m", "z"]);
  });

  it("counts registry entries by status and component, and lists orphans oldest first", () => {
    const report = computeStats(registry, {});
    expect(report.registry.total).toBe(5);
    expect(report.registry.active).toBe(3);
    expect(report.registry.orphaned).toBe(2);
    expect(report.registry.byComponent).toStrictEqual({ Footer: 1, Header: 2 });
    expect(report.registry.orphans.map((orphan) => orphan.id)).toStrictEqual(["old2", "old1"]);
  });
});

describe("computeStats locale coverage", () => {
  it("measures coverage, missing, outdated and orphaned keys per locale", () => {
    const report = computeStats(registry, {
      de: {
        messages: { a: "Hallo", b: "Attr", gone: "Alt" },
        sources: { a: "text a", b: "old text b", gone: "gone" },
      },
    });
    expect(report.locales).toHaveLength(1);
    const [de] = report.locales;
    expect(de.locale).toBe("de");
    expect(de.total).toBe(3);
    expect(de.translated).toBe(2);
    expect(de.coverage).toBeCloseTo(2 / 3);
    expect(de.missing).toStrictEqual(["c"]);
    expect(de.outdated).toStrictEqual(["b"]);
    expect(de.orphanedKeys).toStrictEqual(["gone"]);
    expect(report.averageCoverage).toBeCloseTo(2 / 3);
  });

  it("sorts locales and averages coverage across them", () => {
    const report = computeStats(registry, {
      de: { messages: {}, sources: {} },
      fr: { messages: { a: "x", b: "y", c: "z" }, sources: { a: "text a", b: "text b", c: "text c" } },
    });
    expect(report.locales.map((stats) => stats.locale)).toStrictEqual(["de", "fr"]);
    expect(report.locales[0].coverage).toBe(0);
    expect(report.locales[1].coverage).toBe(1);
    expect(report.averageCoverage).toBe(0.5);
  });

  it("reports null average and full coverage when there is nothing to translate", () => {
    expect(computeStats(registry, {}).averageCoverage).toBeNull();
    const empty = computeStats({ costs: {}, entries: {}, version: 1 }, { de: { messages: {}, sources: {} } });
    expect(empty.locales[0].coverage).toBe(1);
    expect(empty.averageCoverage).toBe(1);
  });
});
