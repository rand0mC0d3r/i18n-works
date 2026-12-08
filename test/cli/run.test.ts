import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { Registry, RegistryEntry } from "@i18n-works/core";

import { runCli } from "../../src/cli/run.js";

const browser = vi.hoisted(() => ({ run: vi.fn<() => Promise<void>>(() => Promise.resolve()) }));
vi.mock(import("../../src/cli/browse-terminal.js"), () => ({ runBrowser: browser.run }));

const OLD = "2020-01-01T00:00:00.000Z";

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

/** Sets whether stdin and stdout count as a terminal, returning a function that restores them. */
function setTTY(value: boolean): () => void {
  const streams = [process.stdin, process.stdout];
  const before = streams.map((stream) => Object.getOwnPropertyDescriptor(stream, "isTTY"));
  for (const stream of streams) Object.defineProperty(stream, "isTTY", { configurable: true, value });
  return () =>
    streams.forEach((stream, index) => {
      const descriptor = before[index];
      if (descriptor) Object.defineProperty(stream, "isTTY", descriptor);
      else Reflect.deleteProperty(stream, "isTTY");
    });
}

const printed = (spy: { mock: { calls: string[][] } }): string =>
  spy.mock.calls.map((call) => String(call[0])).join("\n");

let root: string;
let outDir: string;
let restoreTTY: () => void;

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-cli-"));
  outDir = path.join(root, ".i18n-works");
  await mkdir(path.join(outDir, "locales"), { recursive: true });
  await writeFile(
    path.join(root, "i18n-works.config.js"),
    `export default { locales: ["en", "de"], sourceLocale: "en" };\n`,
  );
  vi.spyOn(console, "log").mockReturnValue(undefined);
  vi.spyOn(console, "error").mockReturnValue(undefined);
  browser.run.mockClear();
  restoreTTY = setTTY(false);
});

afterEach(async () => {
  restoreTTY();
  vi.restoreAllMocks();
  await rm(root, { force: true, recursive: true });
});

describe("help and unknown commands", () => {
  it.each([[["help"]], [["--help"]], [["-h"]], [["prune", "--help"]], [["browse", "-h"]]])(
    "prints usage and exits 0 for %j",
    async (argv) => {
      await expect(runCli(argv)).resolves.toBe(0);
      expect(printed(vi.mocked(console.log))).toContain("Usage: vite-i18n [command] [options]");
    },
  );

  it("prints an error and usage and exits 1 for an unknown command", async () => {
    await expect(runCli(["bogus"])).resolves.toBe(1);
    expect(vi.mocked(console.error)).toHaveBeenCalledWith('i18n-works: unknown command "bogus"');
    expect(printed(vi.mocked(console.error))).toContain("Usage: vite-i18n");
  });
});

describe("prune", () => {
  it("reports that there is nothing to prune when no registry exists", async () => {
    await expect(runCli(["prune", "--root", root])).resolves.toBe(0);
    expect(printed(vi.mocked(console.log))).toMatch(/no registry found .*nothing to prune/u);
  });

  it("prints what it removed", async () => {
    const registry: Registry = {
      costs: {},
      entries: { gone: entry("gone", "orphaned", OLD), keep: entry("keep", "active", OLD) },
      version: 1,
    };
    await writeFile(path.join(outDir, "registry.json"), JSON.stringify(registry));
    await writeFile(
      path.join(outDir, "locales", "de.json"),
      JSON.stringify({ messages: { gone: "C", keep: "A" }, sources: {} }),
    );

    await expect(runCli(["prune", "--root", root])).resolves.toBe(0);

    const output = printed(vi.mocked(console.log));
    expect(output).toContain("i18n-works: removed 1 registry entries orphaned for more than 43200 minutes.");
    expect(output).toContain("i18n-works: removed stale keys from 1 locale files.");
    expect(output).not.toContain("locale files for locales not in");
  });
});

describe("prune diagnostics", () => {
  it("logs every removal in debug mode", async () => {
    await writeFile(
      path.join(root, "i18n-works.config.js"),
      `export default { locales: ["de"], sourceLocale: "en" };\n`,
    );
    await writeFile(
      path.join(outDir, "registry.json"),
      JSON.stringify({ entries: { gone: entry("gone", "orphaned", OLD) }, version: 1 }),
    );
    await writeFile(path.join(outDir, "locales", "de.json"), JSON.stringify({ messages: { gone: "C" }, sources: {} }));
    await writeFile(path.join(outDir, "locales", "ro.json"), JSON.stringify({ messages: {}, sources: {} }));

    await expect(runCli(["prune", "--root", root, "--debug"])).resolves.toBe(0);

    const lines = vi
      .mocked(console.log)
      .mock.calls.map((call) => String(call[0]))
      .filter((line) => line.startsWith("[i18n-works debug]"));
    expect(lines).toStrictEqual([
      expect.stringMatching(/removed gone "text gone" \(last seen 2020/u),
      expect.stringMatching(/removed .*ro\.json; its locale is not in i18n-works\.config\.js$/u),
      expect.stringMatching(/removed gone from .*de\.json$/u),
    ]);
    expect(printed(vi.mocked(console.log))).toContain(
      "i18n-works: removed 1 locale files for locales not in i18n-works.config.js.",
    );
  });

  it("rejects a retention that is not a number of minutes", async () => {
    await expect(runCli(["prune", "--root", root, "--retention-minutes", "soon"])).resolves.toBe(1);
    expect(vi.mocked(console.error)).toHaveBeenCalledWith(
      "i18n-works: --retention-minutes must be a number of minutes, 0 or more",
    );
  });

  it("reports a missing configuration and exits 1", async () => {
    await rm(path.join(root, "i18n-works.config.js"));
    await writeFile(path.join(outDir, "registry.json"), JSON.stringify({ entries: {}, version: 1 }));

    await expect(runCli(["prune", "--root", root])).resolves.toBe(1);
    expect(vi.mocked(console.error)).toHaveBeenCalledWith(
      expect.stringContaining("i18n-works.config.js was not found"),
    );
  });
});

describe("browse", () => {
  it("runs browse when no command is given, or when only options are", async () => {
    await writeFile(path.join(outDir, "locales", "de.json"), JSON.stringify({ messages: {}, sources: {} }));
    vi.spyOn(process, "cwd").mockReturnValue(root);
    restoreTTY();
    restoreTTY = setTTY(true);

    await expect(runCli([])).resolves.toBe(0);
    await expect(runCli(["--source-locale", "de"])).resolves.toBe(0);
    expect(browser.run).toHaveBeenCalledTimes(2);
    expect(browser.run).toHaveBeenLastCalledWith([expect.objectContaining({ locale: "de" })], "de", expect.anything());
  });

  it("rejects an unknown option given without a command", async () => {
    await expect(runCli(["--bogus", "--root", root])).resolves.toBe(1);
    expect(printed(vi.mocked(console.error))).toContain("--bogus");
    expect(browser.run).not.toHaveBeenCalled();
  });
});

describe("browse --list output", () => {
  it("lists the languages with --list without a terminal", async () => {
    await writeFile(path.join(outDir, "locales", "de.json"), JSON.stringify({ messages: {}, sources: {} }));
    await writeFile(
      path.join(outDir, "locales", "en.json"),
      JSON.stringify({ messages: { a: "Hello" }, sources: { a: "Hello" } }),
    );

    await expect(runCli(["browse", "--root", root, "--list"])).resolves.toBe(0);
    expect(printed(vi.mocked(console.log))).toMatch(/de\s+0\/1 translated\n.*en\s+1\/1 translated \(source\)/u);
    expect(browser.run).not.toHaveBeenCalled();
  });

  it("adds registry coverage to the list when a registry exists", async () => {
    await writeFile(
      path.join(outDir, "registry.json"),
      JSON.stringify({ entries: { a: entry("a", "active", OLD) }, version: 1 }),
    );
    await writeFile(path.join(outDir, "locales", "de.json"), JSON.stringify({ messages: {}, sources: {} }));

    await expect(runCli(["browse", "--root", root, "--list"])).resolves.toBe(0);
    const output = printed(vi.mocked(console.log));
    expect(output).toContain("Registry: 1 entries (1 active, 0 orphaned)");
    expect(output).toContain("de  0/1 translated (0.0%) · 1 missing · 0 outdated · 0 orphaned");
    expect(browser.run).not.toHaveBeenCalled();
  });

  it("prints the stats report as JSON with --list --json", async () => {
    await writeFile(
      path.join(outDir, "registry.json"),
      JSON.stringify({ entries: { a: entry("a", "active", OLD) }, version: 1 }),
    );
    await writeFile(path.join(outDir, "locales", "de.json"), JSON.stringify({ messages: {}, sources: {} }));

    await expect(runCli(["browse", "--root", root, "--list", "--json"])).resolves.toBe(0);
    const report = JSON.parse(printed(vi.mocked(console.log))) as {
      locales: { locale: string; missing: string[] }[];
      registry: { total: number };
    };
    expect(report.registry.total).toBe(1);
    expect(report.locales).toStrictEqual([expect.objectContaining({ locale: "de", missing: ["a"] })]);
  });
});

describe("browse --list errors and empty catalogue", () => {
  it("reports that there is nothing to report with --list --json when no registry exists", async () => {
    await writeFile(path.join(outDir, "locales", "de.json"), JSON.stringify({ messages: {}, sources: {} }));

    await expect(runCli(["browse", "--root", root, "--list", "--json"])).resolves.toBe(0);
    expect(printed(vi.mocked(console.log))).toMatch(/no registry found .*nothing to report/u);
  });

  it("rejects an unknown option given with --list", async () => {
    await expect(runCli(["browse", "--list", "--bogus"])).resolves.toBe(1);
    expect(vi.mocked(console.error)).toHaveBeenCalledWith(expect.stringContaining("Unknown option '--bogus'"));
  });

  it("rejects an option that is missing its value", async () => {
    await expect(runCli(["browse", "--list", "--directory"])).resolves.toBe(1);
    expect(vi.mocked(console.error)).toHaveBeenCalledWith(
      expect.stringContaining("Option '--directory <value>' argument missing"),
    );
  });

  it("says there is nothing to list when the catalogue directory is empty", async () => {
    await expect(runCli(["browse", "--root", root, "--list"])).resolves.toBe(0);
    expect(printed(vi.mocked(console.log))).toContain("nothing to browse");
  });
});

describe("browse interactive view", () => {
  it("refuses to open the interactive view without a terminal", async () => {
    await writeFile(path.join(outDir, "locales", "de.json"), JSON.stringify({ messages: {}, sources: {} }));

    await expect(runCli(["browse", "--root", root])).resolves.toBe(1);
    expect(printed(vi.mocked(console.error))).toContain("interactive terminal");
    expect(browser.run).not.toHaveBeenCalled();
  });

  it("opens the browser when a terminal is attached", async () => {
    await writeFile(path.join(outDir, "locales", "de.json"), JSON.stringify({ messages: {}, sources: {} }));
    restoreTTY();
    restoreTTY = setTTY(true);

    await expect(runCli(["browse", "--root", root, "--source-locale", "de"])).resolves.toBe(0);
    expect(browser.run).toHaveBeenCalledWith([expect.objectContaining({ locale: "de" })], "de", expect.anything());
  });

  it("reports an empty catalogue instead of opening the browser", async () => {
    restoreTTY();
    restoreTTY = setTTY(true);

    await expect(runCli(["browse", "--root", root])).resolves.toBe(0);
    expect(printed(vi.mocked(console.log))).toContain("nothing to browse");
    expect(browser.run).not.toHaveBeenCalled();
  });
});
