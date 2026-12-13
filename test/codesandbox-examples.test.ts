import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { provisionExample, writeGeneratedExample } from "../scripts/codesandbox/provision";
import type { CodeSandboxSdkLike, SandboxClientLike, SandboxLike } from "../scripts/codesandbox/provision";
import { generateExample, isExampleKey } from "../scripts/codesandbox/registry";
import { EXAMPLE_KEYS } from "../scripts/codesandbox/types";

interface MockSdkBundle {
  batchWrite: ReturnType<typeof vi.fn<SandboxClientLike["fs"]["batchWrite"]>>;
  create: ReturnType<typeof vi.fn<CodeSandboxSdkLike["sandboxes"]["create"]>>;
  disconnect: ReturnType<typeof vi.fn<SandboxClientLike["disconnect"]>>;
  dispose: ReturnType<typeof vi.fn<SandboxClientLike["dispose"]>>;
  getUrl: ReturnType<typeof vi.fn<SandboxClientLike["hosts"]["getUrl"]>>;
  hibernate: ReturnType<typeof vi.fn<CodeSandboxSdkLike["sandboxes"]["hibernate"]>>;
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
  const hibernate = vi.fn<CodeSandboxSdkLike["sandboxes"]["hibernate"]>(() => Promise.resolve());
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
    hibernate,
    resume,
    run,
    runBackground,
    sdk: { sandboxes: { create, hibernate, resume } },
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

const PREBUILT_CATALOG_KEYS = EXAMPLE_KEYS.filter((key) => key !== "analog" && key !== "astro");

describe("generateExample registry", () => {
  it("covers all 18 installation guides and validates keys", () => {
    expect(EXAMPLE_KEYS).toHaveLength(18);
    expect(isExampleKey("react")).toBeTruthy();
    expect(isExampleKey("tanstack-start")).toBeTruthy();
    expect(isExampleKey("unknown")).toBeFalsy();
  });

  it("generates valid project manifests and CodeSandbox task configs for every guide", async () => {
    for (const key of EXAMPLE_KEYS) {
      const example = await generateExample(key, "0.1.62");
      expect(example.key).toBe(key);
      expect(example.locales).toStrictEqual(["en", "de", "fr", "es"]);
      expect(example.files[".codesandbox/setup.sh"]).toBeDefined();
      expect(example.files[".codesandbox/tasks.json"]).toBeDefined();
      expect(example.files["i18n-works.config.js"]).toBeDefined();
      const pkg = readJsonRecord(example.files, "package.json") as { dependencies: Record<string, string> };
      expect(pkg.dependencies["i18n-works"]).toBe("^0.1.62");
      const tasks = readJsonRecord(example.files, ".codesandbox/tasks.json") as {
        tasks: { dev: { preview: { port: number }; runAtStart: boolean } };
      };
      expect(tasks.tasks.dev.runAtStart).toBeTruthy();
      expect(tasks.tasks.dev.preview.port).toBe(example.port);
    }
  });
});

describe("generateExample catalogues and disk output", () => {
  it("populates complete translated catalogues matching extracted registry IDs", async () => {
    for (const key of PREBUILT_CATALOG_KEYS) {
      const example = await generateExample(key, "0.1.62");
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
    const example = await generateExample("svelte", "0.1.62");
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-csb-"));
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

describe("provisionExample creation", () => {
  it("rejects when CSB_API_KEY is missing", async () => {
    await expect(provisionExample("react", { apiKey: "   ", version: "0.1.62" })).rejects.toThrow(
      "Missing CSB_API_KEY",
    );
  });

  it("creates a public sandbox, uploads files, starts dev server, disconnects, and hibernates", async () => {
    const mock = createMockSdk("abc123");
    const entry = await provisionExample("vue", {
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
    expect(mock.waitForPort).toHaveBeenCalledWith(5173, { timeoutMs: 120_000 });
    expect(mock.disconnect).toHaveBeenCalledTimes(1);
    expect(mock.dispose).toHaveBeenCalledTimes(1);
    expect(mock.hibernate).toHaveBeenCalledWith("abc123");
    expect(entry.sandboxId).toBe("abc123");
    expect(entry.previewUrl).toBe("https://abc123-5173.csb.app");
    expect(entry.embedUrl).toBe("https://codesandbox.io/p/devbox/abc123?embed=1&file=%2Fsrc%2FInbox.vue");
  });
});

describe("provisionExample resume", () => {
  it("resumes an existing sandbox when an ID is already recorded", async () => {
    const mock = createMockSdk("existing42");
    const entry = await provisionExample("next", {
      apiKey: "csb_test_token",
      createSdk: () => mock.sdk,
      existingSandboxId: "existing42",
      hibernate: false,
      version: "0.1.62",
    });

    expect(mock.resume).toHaveBeenCalledWith("existing42");
    expect(mock.create).not.toHaveBeenCalled();
    expect(mock.waitForPort).toHaveBeenCalledWith(3000, { timeoutMs: 120_000 });
    expect(mock.hibernate).not.toHaveBeenCalled();
    expect(entry.sandboxId).toBe("existing42");
  });
});
