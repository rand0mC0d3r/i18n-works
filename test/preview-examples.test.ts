import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { buildPreviewExample, writeGeneratedExample } from "../scripts/previews/build";
import { generateExample, isExampleKey } from "../scripts/previews/registry";
import { EXAMPLE_KEYS } from "../scripts/previews/types";

function readJsonRecord(files: Partial<Record<string, string>>, key: string): unknown {
  const content = files[key];
  if (content === undefined) {
    throw new Error(`Missing generated file "${key}"`);
  }
  return JSON.parse(content);
}

const PREBUILT_CATALOG_KEYS = EXAMPLE_KEYS.filter((key) => key !== "analog" && key !== "astro");

describe("generateExample preview registry", () => {
  it("covers all framework and bundler preview guides and validates keys", () => {
    expect(EXAMPLE_KEYS).toHaveLength(20);
    expect(isExampleKey("react")).toBeTruthy();
    expect(isExampleKey("parcel")).toBeTruthy();
    expect(isExampleKey("turbopack")).toBeTruthy();
    expect(isExampleKey("tanstack-start")).toBeTruthy();
    expect(isExampleKey("unknown")).toBeFalsy();
  });

  it("generates static preview projects without CodeSandbox scaffolding", async () => {
    for (const key of EXAMPLE_KEYS) {
      const example = await generateExample(key, "0.1.64");
      expect(example.key).toBe(key);
      expect(example.locales).toStrictEqual(["en", "de", "fr", "es"]);
      expect(example.previewPath).toBe(`/i18n-works/previews/${key}/`);
      expect(example.files[".codesandbox/setup.sh"]).toBeUndefined();
      expect(example.files[".codesandbox/tasks.json"]).toBeUndefined();
      expect(example.files["i18n-works.config.js"]).toBeDefined();
      expect(example.files[example.entryFile]).toBeDefined();
      const pkg = readJsonRecord(example.files, "package.json") as { dependencies: Record<string, string> };
      expect(pkg.dependencies["i18n-works"]).toBe("^0.1.64");
    }
  });
});

describe("generateExample catalogues and disk output", () => {
  it("populates complete translated catalogues matching extracted registry IDs", async () => {
    for (const key of PREBUILT_CATALOG_KEYS) {
      const example = await generateExample(key, "0.1.64");
      const registry = readJsonRecord(example.files, ".i18n-works/registry.json") as {
        entries: Record<string, { source: string }>;
      };
      const ids = Object.keys(registry.entries).toSorted();
      expect(ids.length).toBeGreaterThan(0);

      for (const locale of ["en", "de", "fr", "es"]) {
        const catalog = readJsonRecord(example.files, `.i18n-works/locales/${locale}.json`) as {
          messages: Record<string, string>;
        };
        expect(Object.keys(catalog.messages).toSorted()).toStrictEqual(ids);
      }
    }
  });

  it("writes generated example files to disk cleanly", async () => {
    const example = await generateExample("svelte", "0.1.64");
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-preview-"));
    try {
      await writeGeneratedExample(tempDir, example.files);
      const writtenInbox = await readFile(path.join(tempDir, "src/Inbox.svelte"), "utf8");
      expect(writtenInbox).toContain('t("Hello {name}", { name })');
      expect(writtenInbox).toContain('tt("{count} files", { count })');
    } finally {
      await rm(tempDir, { force: true, recursive: true });
    }
  });
});

describe("buildPreviewExample static output", () => {
  it("copies built output, static assets, strips .vite metadata, and snapshots source files", async () => {
    const previewsRoot = await mkdtemp(path.join(os.tmpdir(), "i18n-works-previews-out-"));
    try {
      const runCommand = vi.fn<(command: string, cwd: string) => void>((_command, cwd) => {
        mkdirSync(path.join(cwd, "dist/.vite"), { recursive: true });
        writeFileSync(path.join(cwd, "dist/main.js"), "console.log('ok');\n", "utf8");
        writeFileSync(path.join(cwd, "dist/.vite/manifest.json"), "{}\n", "utf8");
      });

      const entry = await buildPreviewExample("esbuild", {
        previewsRoot,
        runCommand,
        version: "0.1.64",
      });

      expect(runCommand).toHaveBeenCalledWith("npm run build", expect.any(String));
      expect(entry.previewPath).toBe("/i18n-works/previews/esbuild/");
      expect(entry.entryFile).toBe("build.mjs");
      expect(Object.keys(entry.files)).toContain("build.mjs");
      expect(Object.keys(entry.files)).toContain(".i18n-works/locales/de.json");
      expect(existsSync(path.join(previewsRoot, "esbuild/index.html"))).toBeTruthy();
      expect(existsSync(path.join(previewsRoot, "esbuild/styles.css"))).toBeTruthy();
      expect(existsSync(path.join(previewsRoot, "esbuild/main.js"))).toBeTruthy();
      expect(existsSync(path.join(previewsRoot, "esbuild/.vite"))).toBeFalsy();
    } finally {
      await rm(previewsRoot, { force: true, recursive: true });
    }
  });
});
