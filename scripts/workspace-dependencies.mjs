import { spawnSync } from "node:child_process";
import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2];

async function directories(parent) {
  const entries = await readdir(parent, { withFileTypes: true });
  return entries.filter((entry) => entry.isDirectory() && entry.name !== ".git");
}

function runPnpm(args, cwd = ROOT) {
  const result = spawnSync("pnpm", args, { cwd, stdio: "inherit", shell: process.platform === "win32" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

async function cleanNodeModules(directory) {
  for (const entry of await directories(directory)) {
    const child = path.join(directory, entry.name);
    if (entry.name === "node_modules") {
      await rm(child, { recursive: true, force: true });
    } else {
      await cleanNodeModules(child);
    }
  }
}

if (mode === "install") {
  runPnpm(["install", "--frozen-lockfile"]);
  for (const entry of await directories(path.join(ROOT, "examples"))) {
    const project = path.join(ROOT, "examples", entry.name);
    runPnpm(["install", "--frozen-lockfile", "--ignore-workspace"], project);
  }
  runPnpm(["install", "--frozen-lockfile", "--ignore-workspace"], path.join(ROOT, "documentation"));
} else if (mode === "clean") {
  await cleanNodeModules(ROOT);
} else {
  console.error("Usage: node scripts/workspace-dependencies.mjs <install|clean>");
  process.exitCode = 2;
}
