import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { planPrune, prune } from "../../src/cli/prune.js";
import type { Registry, RegistryEntry } from "../../src/types.js";

const OLD = "2020-01-01T00:00:00.000Z";
const RECENT = new Date().toISOString();

function entry(id: string, status: RegistryEntry["status"], lastSeen: string): RegistryEntry {
  return {
    component: "App",
    fingerprint: id,
    firstSeen: OLD,
    id,
    lastSeen,
    location: "src/a.tsx:1",
    source: `text ${id}`,
    status,
  };
}

let root: string;
let outDir: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-prune-"));
  outDir = path.join(root, ".i18n-works");
  await mkdir(path.join(outDir, "locales"), { recursive: true });
  await writeFile(
    path.join(root, "vite-i18n.config.js"),
    `export default { locales: ["en", "de"], sourceLocale: "en" };\n`,
  );
});

afterEach(async () => {
  await rm(root, { force: true, recursive: true });
});

describe("prune", () => {
  it("reports no registry and creates nothing when none exists", async () => {
    const result = await prune({ root });
    expect(result.registryFound).toBeFalsy();
    expect(result.removedEntries).toStrictEqual([]);
    expect(existsSync(path.join(outDir, "registry.json"))).toBeFalsy();
  });
});

describe("prune removals", () => {
  it("removes orphans past retention, keeps active and recent orphans, and strips stale locale keys", async () => {
    const registry: Registry = {
      costs: {},
      entries: {
        gone: entry("gone", "orphaned", OLD),
        keep: entry("keep", "active", RECENT),
        recent: entry("recent", "orphaned", RECENT),
      },
      version: 1,
    };
    await writeFile(path.join(outDir, "registry.json"), JSON.stringify(registry));
    await writeFile(
      path.join(outDir, "locales", "de.json"),
      JSON.stringify({ messages: { gone: "C", keep: "A", recent: "B" }, sources: { gone: "C-src", keep: "A-src" } }),
    );
    await writeFile(path.join(outDir, "locales", "notes.txt"), "ignored");

    const result = await prune({ root });

    expect(result.registryFound).toBeTruthy();
    expect(result.removedEntries.map((removed) => removed.id)).toStrictEqual(["gone"]);
    expect(result.catalogs).toHaveLength(1);
    expect(result.catalogs[0].file).toBe(path.join(outDir, "locales", "de.json"));
    expect(result.catalogs[0].removed.toSorted()).toStrictEqual(["gone", "recent"]);
    expect(result.removedLocaleFiles).toStrictEqual([]);

    const saved = JSON.parse(await readFile(path.join(outDir, "registry.json"), "utf8")) as Registry;
    expect(Object.keys(saved.entries)).toStrictEqual(["keep", "recent"]);
    const locale = JSON.parse(await readFile(path.join(outDir, "locales", "de.json"), "utf8")) as {
      messages: unknown;
      sources: unknown;
    };
    expect(locale.messages).toStrictEqual({ keep: "A" });
    expect(locale.sources).toStrictEqual({ keep: "A-src" });
    expect(await readFile(path.join(outDir, "locales", "notes.txt"), "utf8")).toBe("ignored");
  });
});

describe("prune planning", () => {
  it("plans the same removals as prune without writing any file", async () => {
    const registryBefore = JSON.stringify({
      entries: { gone: entry("gone", "orphaned", OLD), keep: entry("keep", "active", RECENT) },
      version: 1,
    });
    const localeBefore = JSON.stringify({ messages: { gone: "C", keep: "A" }, sources: {} });
    await writeFile(path.join(outDir, "registry.json"), registryBefore);
    await writeFile(path.join(outDir, "locales", "de.json"), localeBefore);
    await writeFile(path.join(outDir, "locales", "ro.json"), JSON.stringify({ messages: {}, sources: {} }));

    const plan = await planPrune({ root });

    expect(plan.removedEntries.map((removed) => removed.id)).toStrictEqual(["gone"]);
    expect(plan.registry?.entries).not.toHaveProperty("gone");
    expect(plan.unconfiguredFiles).toStrictEqual([path.join(outDir, "locales", "ro.json")]);
    expect(
      plan.catalogs.map(({ file, pruned, removed }) => ({ file, messages: pruned.messages, removed })),
    ).toStrictEqual([{ file: path.join(outDir, "locales", "de.json"), messages: { keep: "A" }, removed: ["gone"] }]);
    expect(await readFile(path.join(outDir, "registry.json"), "utf8")).toBe(registryBefore);
    expect(await readFile(path.join(outDir, "locales", "de.json"), "utf8")).toBe(localeBefore);
    expect(existsSync(path.join(outDir, "locales", "ro.json"))).toBeTruthy();
  });

  it("plans nothing when there is no registry", async () => {
    const plan = await planPrune({ root });
    expect(plan).toStrictEqual({
      catalogs: [],
      registry: undefined,
      registryFile: path.join(outDir, "registry.json"),
      removedEntries: [],
      unconfiguredFiles: [],
    });
  });
});

describe("prune retention and directories", () => {
  it("leaves the registry and locale files alone when nothing is past retention", async () => {
    const registryBefore = JSON.stringify({ entries: { keep: entry("keep", "active", OLD) }, version: 1 });
    const localeBefore = JSON.stringify({ messages: { keep: "A" }, sources: {} });
    await writeFile(path.join(outDir, "registry.json"), registryBefore);
    await writeFile(path.join(outDir, "locales", "de.json"), localeBefore);

    const result = await prune({ root });

    expect(result.removedEntries).toStrictEqual([]);
    expect(result.catalogs).toStrictEqual([]);
    expect(await readFile(path.join(outDir, "registry.json"), "utf8")).toBe(registryBefore);
    expect(await readFile(path.join(outDir, "locales", "de.json"), "utf8")).toBe(localeBefore);
  });

  it("honours directory and retentionMinutes", async () => {
    const custom = path.join(root, "i18n");
    await mkdir(custom, { recursive: true });
    const registry: Registry = {
      costs: {},
      entries: { gone: entry("gone", "orphaned", new Date(Date.now() - 5 * 60_000).toISOString()) },
      version: 1,
    };
    await writeFile(path.join(custom, "registry.json"), JSON.stringify(registry));

    const result = await prune({ directory: "i18n", retentionMinutes: 1, root });

    expect(result.registryFile).toBe(path.join(custom, "registry.json"));
    expect(result.removedEntries.map((removed) => removed.id)).toStrictEqual(["gone"]);
    const saved = JSON.parse(await readFile(path.join(custom, "registry.json"), "utf8")) as Registry;
    expect(saved.entries).toStrictEqual({});
  });
});

describe("prune locale files", () => {
  it("deletes locale files for locales that are no longer configured and keeps the source locale", async () => {
    await writeFile(
      path.join(root, "vite-i18n.config.js"),
      `export default { locales: ["de"], sourceLocale: "en" };\n`,
    );
    await writeFile(path.join(outDir, "registry.json"), JSON.stringify({ entries: {}, version: 1 }));
    for (const locale of ["en", "de", "ro"]) {
      await writeFile(path.join(outDir, "locales", `${locale}.json`), JSON.stringify({ messages: {}, sources: {} }));
    }

    const result = await prune({ root });

    expect(result.removedLocaleFiles).toStrictEqual([path.join(outDir, "locales", "ro.json")]);
    expect(existsSync(path.join(outDir, "locales", "ro.json"))).toBeFalsy();
    expect(existsSync(path.join(outDir, "locales", "en.json"))).toBeTruthy();
    expect(existsSync(path.join(outDir, "locales", "de.json"))).toBeTruthy();
  });

  it("reads the configuration and locales from root", async () => {
    const app = path.join(root, "app");
    const appOut = path.join(app, ".i18n-works");
    await mkdir(path.join(appOut, "locales"), { recursive: true });
    await writeFile(path.join(app, "vite-i18n.config.js"), `export default { locales: ["de"], sourceLocale: "en" };\n`);
    await writeFile(path.join(appOut, "registry.json"), JSON.stringify({ entries: {}, version: 1 }));
    await writeFile(path.join(appOut, "locales", "de.json"), JSON.stringify({ messages: {}, sources: {} }));
    await writeFile(path.join(appOut, "locales", "ro.json"), JSON.stringify({ messages: {}, sources: {} }));

    const result = await prune({ root: app });

    expect(result.removedLocaleFiles).toStrictEqual([path.join(appOut, "locales", "ro.json")]);
    expect(existsSync(path.join(appOut, "locales", "de.json"))).toBeTruthy();
  });
});

describe("prune configuration errors", () => {
  it("changes nothing and throws when vite-i18n.config.js is missing", async () => {
    await rm(path.join(root, "vite-i18n.config.js"));
    await writeFile(path.join(outDir, "registry.json"), JSON.stringify({ entries: {}, version: 1 }));
    await writeFile(path.join(outDir, "locales", "ro.json"), JSON.stringify({ messages: {}, sources: {} }));

    await expect(prune({ root })).rejects.toThrow("vite-i18n.config.js was not found");
    expect(existsSync(path.join(outDir, "locales", "ro.json"))).toBeTruthy();
  });

  it.each([[-1], [Number.NaN]])("rejects retentionMinutes %s", async (retentionMinutes) => {
    await writeFile(path.join(outDir, "registry.json"), JSON.stringify({ entries: {}, version: 1 }));
    await expect(prune({ retentionMinutes, root })).rejects.toThrow(
      "retentionMinutes must be a number of minutes, 0 or more",
    );
  });
});
