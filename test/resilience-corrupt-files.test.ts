import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { readJsonFile } from "../src/io/files.js";
import { loadRegistry, readLocaleFile } from "../src/io/store.js";
import type { Registry } from "../src/types.js";

const validEntry = {
  component: "App",
  fingerprint: "fp",
  firstSeen: "2026-01-01T00:00:00.000Z",
  id: "msg_a",
  lastSeen: "2026-01-01T00:00:00.000Z",
  location: "App.tsx:1",
  source: "Save",
  status: "active",
};

const validCall = {
  at: "2026-01-01T00:00:00.000Z",
  cost: 0.00001,
  id: "call_a",
  ids: ["msg_a"],
  inputTokens: 10,
  locale: "de",
  model: "gpt-4o-mini",
  outputTokens: 5,
  provider: "openai",
  sourceLocale: "en",
};

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-io-"));
});
afterEach(async () => {
  await rm(dir, { force: true, recursive: true });
});

describe("corrupt JSON file", () => {
  it("returns the fallback and keeps a backup of a corrupt JSON file", async () => {
    const file = path.join(dir, "catalog.json");
    await writeFile(file, "{not json");
    const warn = vi.fn<(message: string) => void>();
    const value = await readJsonFile(file, { fallback: true }, warn);
    expect(value).toStrictEqual({ fallback: true });
    expect(warn).toHaveBeenCalledTimes(1);
    const files = await readdir(dir);
    expect(files.some((f) => f.startsWith("catalog.json.corrupt-"))).toBeTruthy();
    expect(files).not.toContain("catalog.json");
  });
});

describe("registry file recovery", () => {
  it("loads an empty registry when the registry file is corrupt", async () => {
    const file = path.join(dir, "registry.json");
    await writeFile(file, "{bad");
    const warn = vi.fn<(message: string) => void>();
    const registry: Registry = await loadRegistry(file, warn);
    expect(registry).toStrictEqual({ costs: {}, entries: {}, version: 1 });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("is not valid JSON"));
    expect((await readdir(dir)).some((f) => f.startsWith("registry.json.corrupt-"))).toBeTruthy();
  });

  it("loads an empty registry when the registry header has an unknown version", async () => {
    const file = path.join(dir, "registry.json");
    await writeFile(file, JSON.stringify({ entries: {}, version: 99 }));
    const warn = vi.fn<(message: string) => void>();
    await expect(loadRegistry(file, warn)).resolves.toStrictEqual({ costs: {}, entries: {}, version: 1 });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("has an unsupported format"));
  });

  it("keeps valid registry entries and drops invalid ones", async () => {
    const file = path.join(dir, "registry.json");
    await writeFile(file, JSON.stringify({ entries: { msg_a: validEntry, msg_b: { id: "msg_b" } }, version: 1 }));
    const warn = vi.fn<(message: string) => void>();
    const registry = await loadRegistry(file, warn);
    expect(Object.keys(registry.entries)).toStrictEqual(["msg_a"]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("msg_b"));
  });

  it("keeps valid cost records, drops invalid ones, and loads registries written before costs existed", async () => {
    const file = path.join(dir, "registry.json");
    await writeFile(
      file,
      JSON.stringify({ costs: { call_a: validCall, call_b: { id: "call_b" } }, entries: {}, version: 1 }),
    );
    const warn = vi.fn<(message: string) => void>();
    const registry = await loadRegistry(file, warn);
    expect(registry.costs).toStrictEqual({ call_a: validCall });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("call_b"));

    await writeFile(file, JSON.stringify({ entries: {}, version: 1 }));
    expect((await loadRegistry(file)).costs).toStrictEqual({});
  });
});

describe("corrupt locale file", () => {
  it("drops non-text values from a locale file", async () => {
    const file = path.join(dir, "de.json");
    await writeFile(file, JSON.stringify({ messages: { a: "Speichern", b: 3 }, sources: { a: "Save" } }));
    const warn = vi.fn<(message: string) => void>();
    await expect(readLocaleFile(file, warn)).resolves.toStrictEqual({
      messages: { a: "Speichern" },
      sources: { a: "Save" },
    });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"b"'));
  });
});
