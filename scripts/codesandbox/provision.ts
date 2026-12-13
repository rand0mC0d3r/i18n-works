import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CodeSandbox } from "@codesandbox/sdk";

import { generateReactExample } from "./react-example";

export interface SandboxManifestEntry {
  description: string;
  editorUrl: string;
  embedUrl: string;
  entryFile: string;
  generatedAt: string;
  i18nWorksVersion: string;
  locales: string[];
  port: number;
  previewUrl: string;
  sandboxId: string;
  title: string;
}

export interface SandboxManifest {
  react: SandboxManifestEntry;
}

export interface SandboxClientLike {
  commands: {
    run(command: string): Promise<string>;
    runBackground(command: string): Promise<unknown>;
  };
  disconnect(): Promise<void>;
  dispose(): void;
  editorUrl: string;
  fs: {
    batchWrite(files: { content: string; path: string }[]): Promise<void>;
  };
  hosts: {
    getUrl(port: number): string;
  };
  ports: {
    waitForPort(port: number, options?: { timeoutMs?: number }): Promise<unknown>;
  };
}

export interface SandboxLike {
  connect(): Promise<SandboxClientLike>;
  id: string;
}

export interface CodeSandboxSdkLike {
  sandboxes: {
    create(opts: {
      automaticWakeupConfig: { http: boolean; websocket: boolean };
      description: string;
      hibernationTimeoutSeconds: number;
      id?: string;
      privacy: "public";
      tags: string[];
      title: string;
    }): Promise<SandboxLike>;
    resume(sandboxId: string): Promise<SandboxLike>;
  };
}

export interface ProvisionReactOptions {
  apiKey?: string | undefined;
  createSdk?: ((apiKey: string) => CodeSandboxSdkLike) | undefined;
  existingSandboxId?: string | undefined;
  port?: number | undefined;
  templateId?: string | undefined;
  version: string;
}

const DEFAULT_PORT = 5173;
const ENTRY_FILE = "/src/Inbox.tsx";
const PORT_TIMEOUT_MS = 90_000;
const REACT_DESCRIPTION = "Generated React + Vite example running i18n-works with live runtime locale switching.";
const REACT_TITLE = "i18n-works — React + Vite live example";
const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const MANIFEST_PATH = path.join(REPO_ROOT, "documentation/src/data/sandboxes.json");

function createDefaultSdk(apiKey: string): CodeSandboxSdkLike {
  return new CodeSandbox(apiKey);
}

/** Writes every generated example file into `outDir` for local inspection or dry runs. */
export async function writeGeneratedExample(outDir: string, files: Record<string, string>): Promise<void> {
  for (const [relativePath, content] of Object.entries(files)) {
    const targetPath = path.join(outDir, relativePath);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, content, "utf8");
  }
}

function buildEmbedUrl(editorUrl: string, entryFile: string): string {
  const params = new URLSearchParams({ embed: "1", file: entryFile });
  return `${editorUrl}?${params.toString()}`;
}

async function openOrCreateSandbox(
  sdk: CodeSandboxSdkLike,
  options: Pick<ProvisionReactOptions, "existingSandboxId" | "templateId">,
): Promise<SandboxLike> {
  const existingId = options.existingSandboxId?.trim();
  if (existingId !== undefined && existingId.length > 0) {
    return sdk.sandboxes.resume(existingId);
  }
  return sdk.sandboxes.create({
    automaticWakeupConfig: { http: true, websocket: false },
    description: REACT_DESCRIPTION,
    hibernationTimeoutSeconds: 300,
    ...(options.templateId === undefined ? {} : { id: options.templateId }),
    privacy: "public",
    tags: ["docs", "i18n-works", "react", "vite"],
    title: REACT_TITLE,
  });
}

/** Creates or updates a public CodeSandbox microVM running the generated React + Vite example. */
export async function provisionReactSandbox(options: ProvisionReactOptions): Promise<SandboxManifestEntry> {
  const apiKey = options.apiKey?.trim();
  if (apiKey === undefined || apiKey.length === 0) {
    throw new Error(
      "Missing CSB_API_KEY. Create an API token at https://codesandbox.io/t/api and set CSB_API_KEY in your environment or .env.local.",
    );
  }
  const example = await generateReactExample(options.version);
  const port = options.port ?? DEFAULT_PORT;
  const sdk = (options.createSdk ?? createDefaultSdk)(apiKey);
  const sandbox = await openOrCreateSandbox(sdk, options);
  const client = await sandbox.connect();
  try {
    const batch = Object.entries(example.files).map(([filePath, content]) => ({ content, path: filePath }));
    await client.fs.batchWrite(batch);
    await client.commands.run("bash .codesandbox/setup.sh");
    await client.commands.run("npm run build");
    await client.commands.runBackground("npm run dev");
    await client.ports.waitForPort(port, { timeoutMs: PORT_TIMEOUT_MS });
    return {
      description: REACT_DESCRIPTION,
      editorUrl: client.editorUrl,
      embedUrl: buildEmbedUrl(client.editorUrl, ENTRY_FILE),
      entryFile: ENTRY_FILE,
      generatedAt: new Date().toISOString(),
      i18nWorksVersion: example.version,
      locales: [...example.locales],
      port,
      previewUrl: client.hosts.getUrl(port),
      sandboxId: sandbox.id,
      title: REACT_TITLE,
    };
  } finally {
    await client.disconnect();
    client.dispose();
  }
}

async function readRootVersion(): Promise<string> {
  const raw = JSON.parse(await readFile(path.join(REPO_ROOT, "package.json"), "utf8")) as { version: string };
  return raw.version;
}

async function readManifest(): Promise<Partial<SandboxManifest>> {
  try {
    return JSON.parse(await readFile(MANIFEST_PATH, "utf8")) as Partial<SandboxManifest>;
  } catch {
    return {};
  }
}

function parseCliArgs(argv: string[]): { forceNew: boolean; outDir: string | undefined } {
  let forceNew = false;
  let outDir: string | undefined;
  for (let index = 0; index < argv.length; index++) {
    const token = argv[index];
    if (token === "--new") {
      forceNew = true;
    } else if (token === "--out") {
      outDir = argv[index + 1];
      index++;
    }
  }
  return { forceNew, outDir };
}

/** CLI entry point invoked by `bun run docs:sandbox:react`. */
export async function main(argv: string[] = []): Promise<void> {
  const { forceNew, outDir } = parseCliArgs(argv);
  const version = await readRootVersion();

  if (outDir !== undefined) {
    const example = await generateReactExample(version);
    const resolved = path.resolve(REPO_ROOT, outDir);
    await writeGeneratedExample(resolved, example.files);
    console.log(`Generated React example (${Object.keys(example.files).length} files) at ${resolved}`);
    return;
  }

  const current = await readManifest();
  const existingSandboxId = forceNew ? undefined : current.react?.sandboxId;
  const entry = await provisionReactSandbox({
    apiKey: process.env["CSB_API_KEY"],
    ...(existingSandboxId === undefined ? {} : { existingSandboxId }),
    ...(process.env["CSB_TEMPLATE_ID"] === undefined ? {} : { templateId: process.env["CSB_TEMPLATE_ID"] }),
    version,
  });

  const nextManifest: SandboxManifest = { ...current, react: entry };
  await mkdir(path.dirname(MANIFEST_PATH), { recursive: true });
  await writeFile(MANIFEST_PATH, `${JSON.stringify(nextManifest, null, 2)}\n`, "utf8");
  console.log(`Provisioned CodeSandbox React preview: ${entry.sandboxId}`);
  console.log(`  Preview: ${entry.previewUrl}`);
  console.log(`  Editor:  ${entry.editorUrl}`);
  console.log(`  Updated: ${path.relative(REPO_ROOT, MANIFEST_PATH)}`);
  console.log("Next: run `npm --prefix documentation run build` to rebuild the docs.");
}
