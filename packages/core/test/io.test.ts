import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { readJsonFile, renameWithRetry, writeFileAtomic } from "../src/io/files.js";
import { emptyLocaleFile, localeFilePath, pruneCatalog, readLocaleFile, writeLocaleFile } from "../src/io/store.js";

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-io-"));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(dir, { force: true, recursive: true });
});

describe("localeFilePath", () => {
  it("builds a locale file path and rejects an invalid locale tag", () => {
    expect(localeFilePath("out", "de-CH")).toBe(path.join("out", "de-CH.json"));
    expect(() => localeFilePath("out", "not a locale")).toThrow("is not a valid locale tag");
  });
});

describe("readJsonFile", () => {
  it("returns the fallback silently when the file is missing", async () => {
    const warn = vi.fn<(message: string) => void>();
    await expect(readJsonFile(path.join(dir, "missing.json"), { a: 1 }, warn)).resolves.toStrictEqual({ a: 1 });
    expect(warn).not.toHaveBeenCalled();
  });

  it("parses valid JSON", async () => {
    const file = path.join(dir, "ok.json");
    await writeFile(file, '{"a":2}');
    await expect(readJsonFile(file, null)).resolves.toStrictEqual({ a: 2 });
  });

  it("warns and returns the fallback when the file cannot be read for another reason", async () => {
    const warn = vi.fn<(message: string) => void>();
    await expect(readJsonFile(dir, "fallback", warn)).resolves.toBe("fallback");
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/could not read .*EISDIR/u));
  });

  it("moves a corrupt file aside, warns, and returns the fallback", async () => {
    const file = path.join(dir, "bad.json");
    await writeFile(file, "{not json");
    const warn = vi.fn<(message: string) => void>();
    await expect(readJsonFile(file, [], warn)).resolves.toStrictEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/is not valid JSON .* moved to .*bad\.json\.corrupt-/u));
    const backups = (await readdir(dir)).filter((name) => name.startsWith("bad.json.corrupt-"));
    expect(backups).toHaveLength(1);
    await expect(readFile(path.join(dir, backups[0]), "utf8")).resolves.toBe("{not json");
  });
});

describe("writeFileAtomic", () => {
  it("creates missing parent directories and leaves no temp files behind", async () => {
    const file = path.join(dir, "nested", "deep", "out.json");
    await writeFileAtomic(file, "hello");
    await expect(readFile(file, "utf8")).resolves.toBe("hello");
    await expect(readdir(path.dirname(file))).resolves.toStrictEqual(["out.json"]);
  });

  it("replaces existing content", async () => {
    const file = path.join(dir, "out.json");
    await writeFileAtomic(file, "first");
    await writeFileAtomic(file, "second");
    await expect(readFile(file, "utf8")).resolves.toBe("second");
  });
});

describe("readLocaleFile and writeLocaleFile", () => {
  it("returns an empty locale for a missing file", async () => {
    await expect(readLocaleFile(path.join(dir, "de.json"))).resolves.toStrictEqual(emptyLocaleFile());
  });

  it("treats the legacy flat format as empty so it is rebuilt", async () => {
    const file = path.join(dir, "de.json");
    await writeFile(file, JSON.stringify({ save: "Speichern" }));
    await expect(readLocaleFile(file)).resolves.toStrictEqual(emptyLocaleFile());
  });

  it("round-trips messages and sources", async () => {
    const file = path.join(dir, "fr.json");
    await writeLocaleFile(file, { messages: { a: "A" }, sources: { a: "src" } });
    await expect(readLocaleFile(file)).resolves.toStrictEqual({ messages: { a: "A" }, sources: { a: "src" } });
  });
});

describe("pruneCatalog", () => {
  it("keeps only the requested keys and reports the dropped ones", () => {
    const result = pruneCatalog({ a: "1", b: "2", c: "3" }, new Set(["a", "c"]));
    expect(result.catalog).toStrictEqual({ a: "1", c: "3" });
    expect(result.removed).toStrictEqual(["b"]);
  });

  it("does not mutate the input catalog", () => {
    const input = { a: "1", b: "2" };
    pruneCatalog(input, new Set(["a"]));
    expect(input).toStrictEqual({ a: "1", b: "2" });
  });
});

function errnoError(code?: string): NodeJS.ErrnoException {
  return Object.assign(new Error(`rename failed (${code ?? "unknown"})`), code === undefined ? {} : { code });
}

describe("renameWithRetry", () => {
  it("retries transient Windows lock errors and succeeds once unlocked", async () => {
    const renameMock = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(errnoError("EPERM"))
      .mockRejectedValueOnce(errnoError("EBUSY"))
      .mockResolvedValueOnce(undefined);
    await expect(renameWithRetry("a.tmp", "a.json", renameMock, 4)).resolves.toBeUndefined();
    expect(renameMock).toHaveBeenCalledTimes(3);
  });

  it("rethrows non-retryable errors immediately and stops after max attempts", async () => {
    const enoentMock = vi.fn<() => Promise<void>>().mockRejectedValue(errnoError("ENOENT"));
    await expect(renameWithRetry("a.tmp", "a.json", enoentMock, 3)).rejects.toThrow(/ENOENT/u);
    expect(enoentMock).toHaveBeenCalledTimes(1);

    const exhaustedMock = vi.fn<() => Promise<void>>().mockRejectedValue(errnoError("EPERM"));
    await expect(renameWithRetry("a.tmp", "a.json", exhaustedMock, 2)).rejects.toThrow(/EPERM/u);
    expect(exhaustedMock).toHaveBeenCalledTimes(2);

    const codelessMock = vi.fn<() => Promise<void>>().mockRejectedValue(errnoError());
    await expect(renameWithRetry("a.tmp", "a.json", codelessMock, 2)).rejects.toThrow(/unknown/u);
    expect(codelessMock).toHaveBeenCalledTimes(1);
  });
});
