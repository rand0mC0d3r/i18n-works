import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";

import type { CallCost } from "@i18n-works/core";

import type { BrowserData, runBrowser } from "../src/browse-terminal.js";
import { browse, listLanguages } from "../src/browse.js";

type BrowserIo = Parameters<typeof runBrowser>[2];

const firstMessages = (data: BrowserData | undefined): string[] =>
  Object.values(data?.languages[0]?.file.messages ?? {});

const browser = vi.hoisted(() => ({
  run: vi.fn<(_languages?: unknown, _sourceLocale?: unknown, _io?: BrowserIo) => Promise<void>>(() =>
    Promise.resolve(),
  ),
}));
vi.mock(import("../src/browse-terminal.js"), () => ({ runBrowser: browser.run }));

const OLD = "2020-01-01T00:00:00.000Z";

/** A stream that reports itself as a terminal, or not, the way `process.stdin` and `process.stdout` do. */
const stream = (isTTY: boolean): PassThrough & { isTTY: boolean } => Object.assign(new PassThrough(), { isTTY });

const call = (id: string, at: string, cost?: number): CallCost => ({
  at,
  cost,
  id,
  ids: ["a"],
  inputTokens: 100,
  locale: "de",
  model: "gpt-4o",
  outputTokens: 10,
  provider: "openai",
  sourceLocale: "en",
});

let root: string;
let localesDir: string;

const entry = (
  id: string,
  status: string,
  lastSeen: string,
): {
  component: string;
  fingerprint: string;
  firstSeen: string;
  id: string;
  lastSeen: string;
  location: string;
  source: string;
  status: string;
} => ({
  component: "App",
  fingerprint: id,
  firstSeen: OLD,
  id,
  lastSeen,
  location: "src/a.tsx:1",
  source: id,
  status,
});

/** Gives every test in the enclosing describe a fresh project with an English and a German catalogue. */
function useBrowseProject(): void {
  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-browse-"));
    localesDir = path.join(root, ".i18n-works", "locales");
    await mkdir(localesDir, { recursive: true });
    await writeFile(
      path.join(localesDir, "en.json"),
      JSON.stringify({ messages: { a: "Hello" }, sources: { a: "Hello" } }),
    );
    await writeFile(
      path.join(localesDir, "de.json"),
      JSON.stringify({ messages: { a: "Hallo" }, sources: { a: "Hello" } }),
    );
  });

  afterEach(async () => {
    vi.clearAllMocks();
    await rm(root, { force: true, recursive: true });
  });
}

describe("listLanguages", () => {
  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-browse-"));
    localesDir = path.join(root, ".i18n-works", "locales");
    await mkdir(localesDir, { recursive: true });
    await writeFile(
      path.join(localesDir, "en.json"),
      JSON.stringify({ messages: { a: "Hello", b: "Bye" }, sources: { a: "Hello", b: "Bye" } }),
    );
    await writeFile(
      path.join(localesDir, "de.json"),
      JSON.stringify({ messages: { a: "Hallo" }, sources: { a: "Hello" } }),
    );
    await writeFile(path.join(localesDir, "de.sources.json"), JSON.stringify({ messages: {}, sources: {} }));
  });

  afterEach(async () => {
    vi.clearAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("lists every language sorted by locale, skipping legacy sidecars", async () => {
    const { languages, localesDir: dir } = await listLanguages({ root });
    expect(dir).toBe(localesDir);
    expect(languages.map((language) => language.locale)).toStrictEqual(["de", "en"]);
    expect(languages[0].file.messages).toStrictEqual({ a: "Hallo" });
  });

  it("returns no languages when the catalogue directory does not exist", async () => {
    await rm(localesDir, { force: true, recursive: true });
    const { languages } = await listLanguages({ root });
    expect(languages).toStrictEqual([]);
  });

  it("passes invalid locale file contents to onWarning", async () => {
    await writeFile(path.join(localesDir, "de.json"), JSON.stringify({ messages: { a: 1 }, sources: {} }));
    const onWarning = vi.fn<(message: string) => void>();
    const { languages } = await listLanguages({ onWarning, root });
    expect(onWarning).toHaveBeenCalledWith(expect.stringContaining('dropped non-text value for "a"'));
    expect(languages.map((language) => language.locale)).toStrictEqual(["de", "en"]);
  });
});

describe("browse", () => {
  useBrowseProject();

  it("does not open the browser when there are no locale files", async () => {
    await rm(localesDir, { force: true, recursive: true });
    const result = await browse({ input: stream(true), output: stream(true), root });
    expect(result).toStrictEqual({ localesDir, opened: false });
    expect(browser.run).not.toHaveBeenCalled();
  });

  it.each([
    ["the input", false, true],
    ["the output", true, false],
  ])("refuses to open without a terminal for %s", async (_name, inputTTY, outputTTY) => {
    await expect(browse({ input: stream(inputTTY), output: stream(outputTTY), root })).rejects.toThrow(
      "browse needs an interactive terminal",
    );
    expect(browser.run).not.toHaveBeenCalled();
  });
});

describe("browse prune callback", () => {
  useBrowseProject();

  it("passes the start-up evaluation and a prune callback that reloads the data", async () => {
    await writeFile(
      path.join(root, "i18n-works.config.js"),
      `export default { locales: ["en", "de"], sourceLocale: "en" };\n`,
    );
    await rm(path.join(localesDir, "de.sources.json"), { force: true });
    const entries = {
      a: entry("a", "active", new Date().toISOString()),
      b: entry("b", "active", new Date().toISOString()),
      gone: entry("gone", "orphaned", OLD),
    };
    await writeFile(path.join(root, ".i18n-works", "registry.json"), JSON.stringify({ entries, version: 1 }));
    await writeFile(
      path.join(localesDir, "de.json"),
      JSON.stringify({ messages: { a: "Hallo", gone: "Weg" }, sources: {} }),
    );
    const input = stream(true);
    const output = stream(true);

    await browse({ input, output, root });

    const io = browser.run.mock.calls[0]?.[2];
    expect(io?.notice).toStrictEqual({
      status: "ready",
      summary: { orphanedEntries: 1, staleKeys: 1, unconfiguredFiles: 0 },
    });
    const data = await io?.prune?.();
    expect(data?.notice).toStrictEqual({
      status: "ready",
      summary: { orphanedEntries: 0, staleKeys: 0, unconfiguredFiles: 0 },
    });
    expect(data?.languages.map(({ locale }) => locale)).toStrictEqual(["de", "en"]);
    const saved = JSON.parse(await readFile(path.join(root, ".i18n-works", "registry.json"), "utf8")) as {
      entries: object;
    };
    expect(Object.keys(saved.entries)).toStrictEqual(["a", "b"]);
  });
});

describe("browse costs and prune notice", () => {
  useBrowseProject();

  it("shows the costs recorded in the registry, and reloads them after a prune", async () => {
    const costs = {
      c1: call("c1", "2026-11-03T10:00:00.000Z", 0.25),
      c2: call("c2", "2026-12-01T10:00:00.000Z"),
    };
    const registryFile = path.join(root, ".i18n-works", "registry.json");
    await writeFile(registryFile, JSON.stringify({ costs, entries: {}, version: 1 }));
    await writeFile(
      path.join(root, "i18n-works.config.js"),
      `export default { locales: ["en", "de"], sourceLocale: "en" };\n`,
    );

    await browse({ input: stream(true), output: stream(true), root });

    const io = browser.run.mock.calls[0]?.[2];
    expect(io?.costs?.totals).toStrictEqual({ calls: 2, cost: 0.25, inputTokens: 200, outputTokens: 20, unpriced: 1 });
    expect(io?.costs?.months.map(({ label }) => label)).toStrictEqual(["2026-11", "2026-12"]);

    await writeFile(registryFile, JSON.stringify({ costs: { c1: costs.c1 }, entries: {}, version: 1 }));
    const data = await io?.prune?.();
    expect(data?.costs.totals.calls).toBe(1);
  });

  it("reports prune as unavailable when the configuration cannot be loaded", async () => {
    await writeFile(path.join(root, ".i18n-works", "registry.json"), JSON.stringify({ entries: {}, version: 1 }));
    const input = stream(true);
    const output = stream(true);

    await browse({ input, output, root });

    const notice = browser.run.mock.calls[0]?.[2]?.notice;
    expect(notice).toHaveProperty("message", expect.stringMatching(/\S/u));
  });
});

describe("browse translation", () => {
  useBrowseProject();

  it("translates on demand and reports the changed locales and warnings in the status", async () => {
    await writeFile(
      path.join(root, "i18n-works.config.js"),
      `const partial = Object.assign(new Error("rate limited"), { name: "PartialTranslationError", partial: {}, failed: 1 });\n` +
        `export default { locales: ["en", "de"], sourceLocale: "en", provider: { translate: async () => { throw partial; } } };\n`,
    );
    await mkdir(path.join(root, "src"), { recursive: true });
    await writeFile(
      path.join(root, "src", "App.tsx"),
      `import { t } from "virtual:i18n-works";\nexport const App = () => t("Save");\n`,
    );
    await browse({ input: stream(true), output: stream(true), root });

    const data = await browser.run.mock.calls[0]?.[2]?.translate?.();
    expect(data?.status).toMatch(/^Translated de\. .*no translation/u);
    expect(data?.languages.map(({ locale }) => locale)).toStrictEqual(["de", "en"]);
  });

  it("reports an up-to-date run, then a run whose configuration is invalid, in the status", async () => {
    await writeFile(
      path.join(root, "i18n-works.config.js"),
      `export default { locales: ["en", "de"], sourceLocale: "en" };\n`,
    );
    await browse({ input: stream(true), output: stream(true), root });
    const translate = browser.run.mock.calls[0]?.[2]?.translate;

    await translate?.();
    expect((await translate?.())?.status).toBe("Translations are up to date.");

    await writeFile(path.join(root, "i18n-works.config.js"), `export default { locales: "de" };\n`);
    expect((await translate?.())?.status).toMatch(/^Translation failed: /u);
  });
});

describe("browse force translation", () => {
  useBrowseProject();

  it("force translates on demand by wiping non-base locales and re-translating every message", async () => {
    await writeFile(
      path.join(root, "i18n-works.config.js"),
      `export default { locales: ["en", "de"], sourceLocale: "en", provider: { translate: async ({ messages }) => Object.fromEntries(messages.map((m) => [m.id, \`DE:\${m.source}\`])) } };\n`,
    );
    await mkdir(path.join(root, "src"), { recursive: true });
    await writeFile(
      path.join(root, "src", "App.tsx"),
      `import { t } from "virtual:i18n-works";\nexport const App = () => t("Save");\n`,
    );
    await browse({ input: stream(true), output: stream(true), root });
    const forceTranslate = browser.run.mock.calls[0]?.[2]?.forceTranslate;

    const first = await forceTranslate?.();
    expect(first?.status).toBe("Force-translated de.");
    expect(firstMessages(first)).toStrictEqual(["DE:Save"]);

    await writeFile(
      path.join(root, "i18n-works.config.js"),
      `export default { locales: ["en", "de"], sourceLocale: "en" };\n`,
    );
    const wiped = await forceTranslate?.();
    expect(wiped?.status).toBe("Wiped translations; no messages translated.");
    expect(firstMessages(wiped)).toStrictEqual([]);
  });
});
