import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CodeSandbox } from "@codesandbox/sdk";

import { generateExample, isExampleKey } from "./registry";
import { EXAMPLE_KEYS } from "./types";
import type { ExampleKey, GeneratedExample, SandboxManifest, SandboxManifestEntry } from "./types";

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
    hibernate(sandboxId: string): Promise<void>;
    resume(sandboxId: string): Promise<SandboxLike>;
  };
}

export interface ProvisionExampleOptions {
  apiKey?: string | undefined;
  createSdk?: ((apiKey: string) => CodeSandboxSdkLike) | undefined;
  existingSandboxId?: string | undefined;
  hibernate?: boolean | undefined;
  templateId?: string | undefined;
  version: string;
}

const PORT_TIMEOUT_MS = 120_000;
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
  example: GeneratedExample,
  options: Pick<ProvisionExampleOptions, "existingSandboxId" | "templateId">,
): Promise<SandboxLike> {
  const existingId = options.existingSandboxId?.trim();
  if (existingId !== undefined && existingId.length > 0) {
    return sdk.sandboxes.resume(existingId);
  }
  return sdk.sandboxes.create({
    automaticWakeupConfig: { http: true, websocket: false },
    description: example.description,
    hibernationTimeoutSeconds: 300,
    ...(options.templateId === undefined ? {} : { id: options.templateId }),
    privacy: "public",
    tags: [...example.tags],
    title: example.title,
  });
}

/** Creates or updates a public CodeSandbox microVM running the specified generated example. */
export async function provisionExample(
  key: ExampleKey,
  options: ProvisionExampleOptions,
): Promise<SandboxManifestEntry> {
  const apiKey = options.apiKey?.trim();
  if (apiKey === undefined || apiKey.length === 0) {
    throw new Error(
      "Missing CSB_API_KEY. Create an API token at https://codesandbox.io/t/api and set CSB_API_KEY in your environment or .env.local.",
    );
  }
  const example = await generateExample(key, options.version);
  const sdk = (options.createSdk ?? createDefaultSdk)(apiKey);
  const sandbox = await openOrCreateSandbox(sdk, example, options);
  const client = await sandbox.connect();
  let entry: SandboxManifestEntry;
  try {
    const batch = Object.entries(example.files).map(([filePath, content]) => ({ content, path: filePath }));
    await client.fs.batchWrite(batch);
    await client.commands.run(example.setupCommand);
    await client.commands.run(example.buildCommand);
    await client.commands.runBackground(example.devCommand);
    await client.ports.waitForPort(example.port, { timeoutMs: PORT_TIMEOUT_MS });
    entry = {
      description: example.description,
      editorUrl: client.editorUrl,
      embedUrl: buildEmbedUrl(client.editorUrl, example.entryFile),
      entryFile: example.entryFile,
      generatedAt: new Date().toISOString(),
      i18nWorksVersion: example.version,
      locales: [...example.locales],
      port: example.port,
      previewUrl: client.hosts.getUrl(example.port),
      sandboxId: sandbox.id,
      title: example.title,
    };
  } finally {
    await client.disconnect();
    client.dispose();
  }
  if (options.hibernate !== false) {
    await sdk.sandboxes.hibernate(sandbox.id);
  }
  return entry;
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

async function writeManifest(manifest: Partial<SandboxManifest>): Promise<void> {
  const sorted = Object.fromEntries(
    Object.entries(manifest).toSorted(([a], [b]) => a.localeCompare(b)),
  ) as Partial<SandboxManifest>;
  await mkdir(path.dirname(MANIFEST_PATH), { recursive: true });
  await writeFile(MANIFEST_PATH, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");
}

interface CliFlags {
  forceNew: boolean;
  keys: ExampleKey[];
  onlyMissing: boolean;
  outDir: string | undefined;
}

function parseCliArgs(argv: string[]): CliFlags {
  let forceNew = false;
  let onlyMissing = false;
  let outDir: string | undefined;
  let all = false;
  const keys: ExampleKey[] = [];
  for (let index = 0; index < argv.length; index++) {
    const token = argv[index];
    if (token === "--new") forceNew = true;
    else if (token === "--missing") onlyMissing = true;
    else if (token === "--all") all = true;
    else if (token === "--out") {
      outDir = argv[index + 1];
      index++;
    } else if (isExampleKey(token)) keys.push(token);
    else throw new Error(`Unknown argument or example key "${token}". Valid keys: ${EXAMPLE_KEYS.join(", ")}`);
  }
  return { forceNew, keys: all || keys.length === 0 ? [...EXAMPLE_KEYS] : keys, onlyMissing, outDir };
}

/** CLI entry point invoked by `bun run docs:sandboxes`. */
export async function main(argv: string[] = []): Promise<void> {
  const { forceNew, keys, onlyMissing, outDir } = parseCliArgs(argv);
  const version = await readRootVersion();

  if (outDir !== undefined) {
    for (const key of keys) {
      const example = await generateExample(key, version);
      const target = path.resolve(REPO_ROOT, outDir, key);
      await writeGeneratedExample(target, example.files);
      console.log(`Generated ${key} (${Object.keys(example.files).length} files) at ${target}`);
    }
    return;
  }

  const manifest = await readManifest();
  for (const key of keys) {
    const existingId = manifest[key]?.sandboxId ?? "";
    if (onlyMissing && existingId.length > 0) {
      console.log(`Skipping ${key} (already provisioned: ${existingId})`);
      continue;
    }
    console.log(`Provisioning ${key}...`);
    const entry = await provisionExample(key, {
      apiKey: process.env["CSB_API_KEY"],
      ...(forceNew || existingId.length === 0 ? {} : { existingSandboxId: existingId }),
      ...(process.env["CSB_TEMPLATE_ID"] === undefined ? {} : { templateId: process.env["CSB_TEMPLATE_ID"] }),
      version,
    });
    manifest[key] = entry;
    await writeManifest(manifest);
    console.log(`  ${key}: ${entry.sandboxId} -> ${entry.previewUrl}`);
  }
  console.log(`Updated ${path.relative(REPO_ROOT, MANIFEST_PATH)}`);
}
