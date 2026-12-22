import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { generateExample, isExampleKey } from "./registry";
import { EXAMPLE_KEYS } from "./types";
import type { ExampleKey, GeneratedExample, PreviewManifest, PreviewManifestEntry } from "./types";

export interface BuildPreviewOptions {
  previewsRoot?: string | undefined;
  runCommand?: ((command: string, cwd: string) => void) | undefined;
  version: string;
}

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const PREVIEWS_ROOT = path.join(REPO_ROOT, "documentation/public/previews");
const MANIFEST_PATH = path.join(REPO_ROOT, "documentation/src/data/previews.json");

/** Writes every generated example file into `outDir` for local inspection or building. */
export async function writeGeneratedExample(outDir: string, files: Record<string, string>): Promise<void> {
  for (const [relativePath, content] of Object.entries(files)) {
    const targetPath = path.join(outDir, relativePath);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFile(targetPath, content, "utf8");
  }
}

function runShellCommand(command: string, cwd: string): void {
  const [binary, ...args] = command.split(" ");
  if (binary.length === 0) {
    throw new Error(`Empty build command in ${cwd}`);
  }
  const result = spawnSync(binary, args, {
    cwd,
    env: {
      ...process.env,
      ASTRO_TELEMETRY_DISABLED: "1",
      CI: "1",
      NEXT_TELEMETRY_DISABLED: "1",
    },
    shell: process.platform === "win32",
    stdio: "inherit",
  });
  if (result.status !== 0) {
    throw new Error(`Command "${command}" failed in ${cwd} with exit code ${String(result.status)}`);
  }
}

async function prepareNodeModules(
  workDir: string,
  exampleDir: string,
  runner: (cmd: string, cwd: string) => void,
): Promise<void> {
  const localModules = path.join(REPO_ROOT, "examples", exampleDir, "node_modules");
  const targetModules = path.join(workDir, "node_modules");
  if (existsSync(localModules)) {
    await cp(localModules, targetModules, { recursive: true });
    return;
  }
  runner("pnpm install --no-frozen-lockfile", workDir);
}

function collectSourceSnapshot(example: GeneratedExample, workDir: string): Promise<Record<string, string>> {
  return Promise.all(
    example.sourceFiles.map(async (filePath): Promise<[string, string] | undefined> => {
      if (Object.hasOwn(example.files, filePath)) return [filePath, example.files[filePath]];
      const diskPath = path.join(workDir, filePath);
      if (!existsSync(diskPath)) return undefined;
      return [filePath, await readFile(diskPath, "utf8")];
    }),
  ).then((entries) => Object.fromEntries(entries.filter((entry): entry is [string, string] => entry !== undefined)));
}

async function patchTurbopackPreviewConfig(workDir: string, rawConfig: string): Promise<void> {
  // Turbopack requires symlinked monorepo node_modules to live inside `turbopack.root`; the source snapshot keeps the clean user config.
  const patchedConfig = rawConfig
    .replace('import i18nWorks from "@i18n-works/next/turbopack";', 'import { withTurbopack } from "@i18n-works/next";')
    .replace("turbopack: i18nWorks(),", `turbopack: withTurbopack({ root: ${JSON.stringify(REPO_ROOT)} }),`);
  await writeFile(path.join(workDir, "next.config.mjs"), patchedConfig, "utf8");
}

/** Builds a generated example into static assets under `documentation/public/previews/<key>/`. */
export async function buildPreviewExample(
  key: ExampleKey,
  options: BuildPreviewOptions,
): Promise<PreviewManifestEntry> {
  const example = await generateExample(key, options.version);
  const runner = options.runCommand ?? runShellCommand;
  const previewsRoot = options.previewsRoot ?? PREVIEWS_ROOT;
  const workParent = key === "turbopack" ? REPO_ROOT : os.tmpdir();
  const workDir = await mkdtemp(path.join(workParent, `.i18n-works-preview-${key}-`));

  try {
    await writeGeneratedExample(workDir, example.files);
    if (key === "turbopack") await patchTurbopackPreviewConfig(workDir, example.files["next.config.mjs"]);
    await prepareNodeModules(workDir, example.exampleDir, runner);
    runner(example.buildCommand, workDir);

    const builtDir = path.join(workDir, example.outDir);
    if (example.staticAssets !== undefined) {
      await mkdir(builtDir, { recursive: true });
      for (const asset of example.staticAssets) {
        await copyFile(path.join(workDir, asset), path.join(builtDir, path.basename(asset)));
      }
    }

    const destDir = path.join(previewsRoot, key);
    await rm(destDir, { force: true, recursive: true });
    await mkdir(destDir, { recursive: true });
    await cp(builtDir, destDir, { recursive: true });
    await rm(path.join(destDir, ".vite"), { force: true, recursive: true });

    const files = await collectSourceSnapshot(example, workDir);
    return {
      description: example.description,
      entryFile: example.entryFile,
      files,
      generatedAt: new Date().toISOString(),
      i18nWorksVersion: example.version,
      locales: [...example.locales],
      previewPath: example.previewPath,
      title: example.title,
    };
  } finally {
    await rm(workDir, { force: true, recursive: true });
  }
}

async function readUmbrellaVersion(): Promise<string> {
  const raw = JSON.parse(await readFile(path.join(REPO_ROOT, "packages/i18n-works/package.json"), "utf8")) as {
    version: string;
  };
  return raw.version;
}

async function readManifest(): Promise<Partial<PreviewManifest>> {
  try {
    return JSON.parse(await readFile(MANIFEST_PATH, "utf8")) as Partial<PreviewManifest>;
  } catch {
    return {};
  }
}

async function writeManifest(manifest: Partial<PreviewManifest>): Promise<void> {
  const sorted = Object.fromEntries(
    Object.entries(manifest).toSorted(([a], [b]) => a.localeCompare(b)),
  ) as Partial<PreviewManifest>;
  await mkdir(path.dirname(MANIFEST_PATH), { recursive: true });
  await writeFile(MANIFEST_PATH, `${JSON.stringify(sorted, null, 2)}\n`, "utf8");
}

interface CliFlags {
  keys: ExampleKey[];
  outDir: string | undefined;
}

function parseCliArgs(argv: string[]): CliFlags {
  let outDir: string | undefined;
  let all = false;
  const keys: ExampleKey[] = [];
  for (let index = 0; index < argv.length; index++) {
    const token = argv[index];
    if (token === "--all") all = true;
    else if (token === "--out") {
      outDir = argv[index + 1];
      index++;
    } else if (isExampleKey(token)) keys.push(token);
    else throw new Error(`Unknown argument or example key "${token}". Valid keys: ${EXAMPLE_KEYS.join(", ")}`);
  }
  return { keys: all || keys.length === 0 ? [...EXAMPLE_KEYS] : keys, outDir };
}

/** CLI entry point invoked by `bun run docs:previews`. */
export async function main(argv: string[] = []): Promise<void> {
  const { keys, outDir } = parseCliArgs(argv);
  const version = await readUmbrellaVersion();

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
    console.log(`Building preview for ${key}...`);
    const entry = await buildPreviewExample(key, { version });
    manifest[key] = entry;
    await writeManifest(manifest);
    console.log(`  ${key} -> ${entry.previewPath}`);
  }
  console.log(`Updated ${path.relative(REPO_ROOT, MANIFEST_PATH)}`);
}
