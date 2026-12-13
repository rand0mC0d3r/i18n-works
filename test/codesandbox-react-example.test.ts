import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { provisionReactSandbox, writeGeneratedExample } from "../scripts/codesandbox/provision";
import type { CodeSandboxSdkLike, SandboxClientLike, SandboxLike } from "../scripts/codesandbox/provision";
import { generateReactExample } from "../scripts/codesandbox/react-example";

interface MockSdkBundle {
  batchWrite: ReturnType<typeof vi.fn<SandboxClientLike["fs"]["batchWrite"]>>;
  create: ReturnType<typeof vi.fn<CodeSandboxSdkLike["sandboxes"]["create"]>>;
  disconnect: ReturnType<typeof vi.fn<SandboxClientLike["disconnect"]>>;
  dispose: ReturnType<typeof vi.fn<SandboxClientLike["dispose"]>>;
  getUrl: ReturnType<typeof vi.fn<SandboxClientLike["hosts"]["getUrl"]>>;
  resume: ReturnType<typeof vi.fn<CodeSandboxSdkLike["sandboxes"]["resume"]>>;
  run: ReturnType<typeof vi.fn<SandboxClientLike["commands"]["run"]>>;
  runBackground: ReturnType<typeof vi.fn<SandboxClientLike["commands"]["runBackground"]>>;
  sdk: CodeSandboxSdkLike;
  waitForPort: ReturnType<typeof vi.fn<SandboxClientLike["ports"]["waitForPort"]>>;
}

function createMockSdk(sandboxId: string): MockSdkBundle {
  const batchWrite = vi.fn<SandboxClientLike["fs"]["batchWrite"]>(() => Promise.resolve());
  const disconnect = vi.fn<SandboxClientLike["disconnect"]>(() => Promise.resolve());
  const dispose = vi.fn<SandboxClientLike["dispose"]>(() => undefined);
  const getUrl = vi.fn<SandboxClientLike["hosts"]["getUrl"]>((port) => `https://${sandboxId}-${String(port)}.csb.app`);
  const run = vi.fn<SandboxClientLike["commands"]["run"]>(() => Promise.resolve("ok"));
  const runBackground = vi.fn<SandboxClientLike["commands"]["runBackground"]>(() => Promise.resolve({}));
  const waitForPort = vi.fn<SandboxClientLike["ports"]["waitForPort"]>(() =>
    Promise.resolve({ host: "localhost", port: 5173 }),
  );

  const client: SandboxClientLike = {
    commands: { run, runBackground },
    disconnect,
    dispose,
    editorUrl: `https://codesandbox.io/p/devbox/${sandboxId}`,
    fs: { batchWrite },
    hosts: { getUrl },
    ports: { waitForPort },
  };
  const sandbox: SandboxLike = { connect: vi.fn<SandboxLike["connect"]>(() => Promise.resolve(client)), id: sandboxId };
  const create = vi.fn<CodeSandboxSdkLike["sandboxes"]["create"]>(() => Promise.resolve(sandbox));
  const resume = vi.fn<CodeSandboxSdkLike["sandboxes"]["resume"]>(() => Promise.resolve(sandbox));

  return {
    batchWrite,
    create,
    disconnect,
    dispose,
    getUrl,
    resume,
    run,
    runBackground,
    sdk: { sandboxes: { create, resume } },
    waitForPort,
  };
}

function readJsonRecord(files: Partial<Record<string, string>>, key: string): unknown {
  const content = files[key];
  if (content === undefined) {
    throw new Error(`Missing generated file "${key}"`);
  }
  return JSON.parse(content);
}

describe("generateReactExample files", () => {
  it("generates the React + Vite files and pre-built .i18n-works catalogues", async () => {
    const example = await generateReactExample("0.1.62");

    expect(example.locales).toStrictEqual(["en", "de", "fr", "es"]);
    expect(Object.keys(example.files).toSorted()).toStrictEqual([
      ".codesandbox/setup.sh",
      ".codesandbox/tasks.json",
      ".i18n-works/locales/de.json",
      ".i18n-works/locales/en.json",
      ".i18n-works/locales/es.json",
      ".i18n-works/locales/fr.json",
      ".i18n-works/registry.json",
      "i18n-works.config.js",
      "index.html",
      "package.json",
      "src/Inbox.tsx",
      "src/i18n-works-virtual.d.ts",
      "src/main.tsx",
      "src/styles.css",
      "tsconfig.json",
      "vite.config.ts",
    ]);

    const pkg = readJsonRecord(example.files, "package.json") as { dependencies: Record<string, string> };
    expect(pkg.dependencies["i18n-works"]).toBe("^0.1.62");

    const tasks = readJsonRecord(example.files, ".codesandbox/tasks.json") as {
      tasks: { dev: { preview: { port: number }; runAtStart: boolean } };
    };
    expect(tasks.tasks.dev.runAtStart).toBeTruthy();
    expect(tasks.tasks.dev.preview.port).toBe(5173);
    expect(example.files["vite.config.ts"]).toContain("plugins: [i18nWorks(), react()]");
    expect(example.files["vite.config.ts"]).toContain(".csb.app");
  });
});

describe("generateReactExample catalogues and output", () => {
  it("populates complete translated catalogues matching the extracted registry IDs", async () => {
    const example = await generateReactExample("0.1.62");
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

    const de = readJsonRecord(example.files, ".i18n-works/locales/de.json") as { messages: Record<string, string> };
    expect(Object.values(de.messages)).toContain("Hallo {name}");
    expect(Object.values(de.messages)).toContain("{count, plural, =0 {Keine Dateien} one {# Datei} other {# Dateien}}");
  });

  it("writes the generated example files to disk cleanly", async () => {
    const example = await generateReactExample("0.1.62");
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-csb-"));
    try {
      await writeGeneratedExample(tempDir, example.files);
      const writtenInbox = await readFile(path.join(tempDir, "src/Inbox.tsx"), "utf8");
      expect(writtenInbox).toContain('t("Hello {name}", { name })');
      expect(writtenInbox).toContain('tt("{count} files", { count })');
    } finally {
      await rm(tempDir, { force: true, recursive: true });
    }
  });
});

describe("provisionReactSandbox", () => {
  it("rejects when CSB_API_KEY is missing", async () => {
    await expect(provisionReactSandbox({ apiKey: "   ", version: "0.1.62" })).rejects.toThrow("Missing CSB_API_KEY");
  });

  it("creates a public sandbox, uploads files, starts Vite, and disconnects", async () => {
    const mock = createMockSdk("abc123");
    const entry = await provisionReactSandbox({
      apiKey: "csb_test_token",
      createSdk: () => mock.sdk,
      version: "0.1.62",
    });

    expect(mock.create).toHaveBeenCalledWith(
      expect.objectContaining({
        automaticWakeupConfig: { http: true, websocket: false },
        privacy: "public",
      }),
    );
    expect(mock.resume).not.toHaveBeenCalled();
    expect(mock.batchWrite).toHaveBeenCalledTimes(1);
    expect(mock.run).toHaveBeenCalledWith("bash .codesandbox/setup.sh");
    expect(mock.run).toHaveBeenCalledWith("npm run build");
    expect(mock.runBackground).toHaveBeenCalledWith("npm run dev");
    expect(mock.waitForPort).toHaveBeenCalledWith(5173, { timeoutMs: 90_000 });
    expect(mock.disconnect).toHaveBeenCalledTimes(1);
    expect(mock.dispose).toHaveBeenCalledTimes(1);
    expect(entry.sandboxId).toBe("abc123");
    expect(entry.previewUrl).toBe("https://abc123-5173.csb.app");
    expect(entry.editorUrl).toBe("https://codesandbox.io/p/devbox/abc123");
    expect(entry.embedUrl).toBe("https://codesandbox.io/p/devbox/abc123?embed=1&file=%2Fsrc%2FInbox.tsx");
  });

  it("resumes an existing sandbox when an ID is already recorded", async () => {
    const mock = createMockSdk("existing42");
    const entry = await provisionReactSandbox({
      apiKey: "csb_test_token",
      createSdk: () => mock.sdk,
      existingSandboxId: "existing42",
      version: "0.1.62",
    });

    expect(mock.resume).toHaveBeenCalledWith("existing42");
    expect(mock.create).not.toHaveBeenCalled();
    expect(mock.disconnect).toHaveBeenCalledTimes(1);
    expect(entry.sandboxId).toBe("existing42");
  });
});
