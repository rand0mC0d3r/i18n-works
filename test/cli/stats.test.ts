import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { stats } from "../../src/cli/stats.js";
import type { Registry, RegistryEntry } from "../../src/types.js";

const OLD = "2020-01-01T00:00:00.000Z";
const OLDER = "2019-01-01T00:00:00.000Z";

function entry(id: string, overrides: Partial<RegistryEntry> = {}): RegistryEntry {
  return {
    component: "App",
    fingerprint: id,
    firstSeen: OLD,
    id,
    lastSeen: OLD,
    location: "src/a.tsx:1",
    source: `text ${id}`,
    status: "active",
    ...overrides,
  };
}

let root: string;
let outDir: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-stats-"));
  outDir = path.join(root, ".i18n-works");
  await mkdir(path.join(outDir, "locales"), { recursive: true });
});

afterEach(async () => {
  await rm(root, { force: true, recursive: true });
});

describe("stats", () => {
  it("reports no registry and no report when none exists", async () => {
    const result = await stats({ root });
    expect(result.registryFound).toBeFalsy();
    expect(result.report).toBeUndefined();
  });
});

describe("stats registry and locale coverage", () => {
  it("computes registry counts, per-locale coverage and orphans", async () => {
    const registry: Registry = {
      costs: {},
      entries: {
        a: entry("a", { component: "Header" }),
        b: entry("b", { component: "Header" }),
        c: entry("c", { component: "Footer" }),
        gone: entry("gone", { lastSeen: OLDER, status: "orphaned" }),
      },
      version: 1,
    };
    await writeFile(path.join(outDir, "registry.json"), JSON.stringify(registry));
    await writeFile(
      path.join(outDir, "locales", "de.json"),
      JSON.stringify({
        messages: { a: "Hallo", b: "Attr", stale: "Alt" },
        sources: { a: "text a", b: "old b", stale: "x" },
      }),
    );

    const { report } = await stats({ root });

    expect(report?.registry).toMatchObject({ active: 3, byComponent: { Footer: 1, Header: 2 }, orphaned: 1, total: 4 });
    expect(report?.registry.orphans.map((orphan) => orphan.id)).toStrictEqual(["gone"]);
    expect(report?.locales).toStrictEqual([
      {
        coverage: 2 / 3,
        locale: "de",
        missing: ["c"],
        orphanedKeys: ["stale"],
        outdated: ["b"],
        total: 3,
        translated: 2,
      },
    ]);
    expect(report?.averageCoverage).toBe(2 / 3);
  });
});

describe("stats locale files", () => {
  it("skips the source locale, legacy sidecars and non-JSON files", async () => {
    await writeFile(path.join(outDir, "registry.json"), JSON.stringify({ entries: { a: entry("a") }, version: 1 }));
    await writeFile(path.join(outDir, "locales", "en.json"), JSON.stringify({ messages: {}, sources: {} }));
    await writeFile(path.join(outDir, "locales", "de.json.sources.json"), JSON.stringify({}));
    await writeFile(path.join(outDir, "locales", "notes.txt"), "ignored");

    const { report } = await stats({ root });

    expect(report?.locales).toStrictEqual([]);
    expect(report?.averageCoverage).toBeNull();
  });

  it("honours directory and sourceLocale", async () => {
    const custom = path.join(root, "i18n");
    await mkdir(path.join(custom, "locales"), { recursive: true });
    await writeFile(path.join(custom, "registry.json"), JSON.stringify({ entries: { a: entry("a") }, version: 1 }));
    await writeFile(
      path.join(custom, "locales", "de.json"),
      JSON.stringify({ messages: { a: "Hallo" }, sources: { a: "text a" } }),
    );
    await writeFile(path.join(custom, "locales", "en-GB.json"), JSON.stringify({ messages: {}, sources: {} }));

    const { registryFile, report } = await stats({ directory: "i18n", root, sourceLocale: "en-GB" });

    expect(registryFile).toBe(path.join(custom, "registry.json"));
    expect(report?.locales.map((locale) => locale.locale)).toStrictEqual(["de"]);
    expect(report?.locales[0].coverage).toBe(1);
  });

  it("passes invalid locale file contents to onWarning and drops them", async () => {
    await writeFile(path.join(outDir, "registry.json"), JSON.stringify({ entries: { a: entry("a") }, version: 1 }));
    await writeFile(path.join(outDir, "locales", "de.json"), "{not json");
    const onWarning = vi.fn<(message: string) => void>();

    const { report } = await stats({ onWarning, root });

    expect(onWarning).toHaveBeenCalled();
    expect(report?.locales).toHaveLength(1);
  });
});
