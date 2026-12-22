import { execFileSync, spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../../.github/scripts/release.ts", import.meta.url));

let dir: string;

interface ManifestFixture {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  name?: string;
  peerDependencies?: Record<string, string>;
  private?: boolean;
  repository?: { directory?: string; type: string; url: string };
  version?: string;
}

async function copyReleaseScript(targetDir: string): Promise<void> {
  await mkdir(path.join(targetDir, ".github/scripts"), { recursive: true });
  await cp(SCRIPT, path.join(targetDir, ".github/scripts/release.ts"));
}

async function writeJson(file: string, value: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

async function writePackageFixture(targetDir: string): Promise<void> {
  await copyReleaseScript(targetDir);
  await writeJson(path.join(targetDir, "package.json"), {
    devDependencies: { "@i18n-works/next": "0.1.49", "i18n-works": "0.1.49" },
    name: "i18n-works-monorepo",
    private: true,
  });
  await writeJson(path.join(targetDir, "packages/core/package.json"), {
    name: "@i18n-works/core",
    version: "0.1.49",
  });
  await writeJson(path.join(targetDir, "packages/next/package.json"), {
    dependencies: { "@i18n-works/core": "0.1.49" },
    name: "@i18n-works/next",
    peerDependencies: { "@i18n-works/vue": "0.1.49", next: ">=15.0.0" },
    version: "0.1.49",
  });
  await writeJson(path.join(targetDir, "packages/i18n-works/package.json"), {
    dependencies: { "@i18n-works/core": "0.1.49" },
    name: "i18n-works",
    version: "0.1.49",
  });
}

async function readManifest(file: string): Promise<ManifestFixture> {
  return JSON.parse(await readFile(file, "utf8")) as ManifestFixture;
}

function runRelease(targetDir: string, args: string[]): ReturnType<typeof spawnSync> {
  return spawnSync(process.execPath, [path.join(targetDir, ".github/scripts/release.ts"), ...args], {
    cwd: targetDir,
    encoding: "utf8",
  });
}

function initGitRepo(targetDir: string, tag: string, commits: string[]): void {
  const git = (...args: string[]): void => {
    execFileSync("git", args, { cwd: targetDir, stdio: "ignore" });
  };
  git("init");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.com");
  git("commit", "--allow-empty", "-m", "chore: initial");
  git("tag", tag);
  for (const message of commits) {
    git("commit", "--allow-empty", "-m", message);
  }
}

function parseKeyValues(stdout: string): Record<string, string> {
  return Object.fromEntries(
    stdout
      .trim()
      .split(/\r?\n/u)
      .filter(Boolean)
      .map((line) => {
        const index = line.indexOf("=");
        return [line.slice(0, index), line.slice(index + 1)] as const;
      }),
  );
}

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-release-"));
});

afterEach(async () => {
  await rm(dir, { force: true, recursive: true });
});

describe("release set-version", () => {
  it("updates every publishable package and keeps private root dependencies on workspace links", async () => {
    await writePackageFixture(dir);

    const result = runRelease(dir, ["set-version", "0.2.0"]);

    expect(result.status).toBe(0);
    const root = await readManifest(path.join(dir, "package.json"));
    const nextPkg = await readManifest(path.join(dir, "packages/next/package.json"));
    const umbrella = await readManifest(path.join(dir, "packages/i18n-works/package.json"));
    expect(root.version).toBeUndefined();
    expect(root.devDependencies).toStrictEqual({
      "@i18n-works/next": "workspace:*",
      "i18n-works": "workspace:*",
    });
    expect(nextPkg.version).toBe("0.2.0");
    expect(nextPkg.dependencies).toStrictEqual({ "@i18n-works/core": "^0.2.0" });
    expect(nextPkg.peerDependencies).toStrictEqual({ "@i18n-works/vue": "^0.2.0", next: ">=15.0.0" });
    expect(nextPkg.repository).toStrictEqual({
      directory: "packages/next",
      type: "git",
      url: "git+https://github.com/rand0mC0d3r/i18n-works.git",
    });
    expect(umbrella.version).toBe("0.2.0");
    expect(umbrella.dependencies).toStrictEqual({ "@i18n-works/core": "^0.2.0" });
  });
});

describe("release publish-order", () => {
  it("prints workspace packages in topological dependency order", async () => {
    await writePackageFixture(dir);

    const result = runRelease(dir, ["publish-order"]);

    expect(result.status).toBe(0);
    const order = String(result.stdout).trim().split(/\r?\n/u);
    expect(order).toStrictEqual(["packages/core", "packages/i18n-works", "packages/next"]);
  });

  it("computes the real repository publish order with dependencies before dependents", () => {
    const repoRoot = fileURLToPath(new URL("../..", import.meta.url));
    const result = runRelease(repoRoot, ["publish-order"]);

    expect(result.status).toBe(0);
    const order = String(result.stdout).trim().split(/\r?\n/u);
    expect(order).toHaveLength(15);
    expect(order.indexOf("packages/core")).toBeLessThan(order.indexOf("packages/compiler"));
    expect(order.indexOf("packages/runtime")).toBeLessThan(order.indexOf("packages/build"));
    expect(order.indexOf("packages/core")).toBeLessThan(order.indexOf("packages/build"));
    expect(order.indexOf("packages/build")).toBeLessThan(order.indexOf("packages/unplugin"));
    expect(order.indexOf("packages/build")).toBeLessThan(order.indexOf("packages/cli"));
    expect(order.indexOf("packages/unplugin")).toBeLessThan(order.indexOf("packages/i18n-works"));
    expect(order.indexOf("packages/cli")).toBeLessThan(order.indexOf("packages/i18n-works"));
  });

  it("fails when publishable packages contain a dependency cycle", async () => {
    await copyReleaseScript(dir);
    await writeJson(path.join(dir, "packages/a/package.json"), {
      dependencies: { "@i18n-works/b": "0.1.0" },
      name: "@i18n-works/a",
      version: "0.1.0",
    });
    await writeJson(path.join(dir, "packages/b/package.json"), {
      dependencies: { "@i18n-works/a": "0.1.0" },
      name: "@i18n-works/b",
      version: "0.1.0",
    });

    const result = runRelease(dir, ["publish-order"]);

    expect(result.status).toBe(1);
    expect(String(result.stderr)).toContain("Circular workspace dependencies");
  });
});

describe("release next-version", () => {
  it("maps feat to minor, fix/perf to patch, breaking to major, and chore to none", async () => {
    await copyReleaseScript(dir);
    initGitRepo(dir, "v0.1.73", ["chore: housekeeping"]);
    expect(parseKeyValues(String(runRelease(dir, ["next-version"]).stdout))).toMatchObject({
      bump: "none",
      version: "",
    });

    execFileSync("git", ["commit", "--allow-empty", "-m", "fix: patch bug"], { cwd: dir, stdio: "ignore" });
    expect(parseKeyValues(String(runRelease(dir, ["next-version"]).stdout))).toMatchObject({
      bump: "patch",
      version: "0.1.74",
    });

    execFileSync("git", ["commit", "--allow-empty", "-m", "feat: add minor feature"], { cwd: dir, stdio: "ignore" });
    expect(parseKeyValues(String(runRelease(dir, ["next-version"]).stdout))).toMatchObject({
      bump: "minor",
      version: "0.2.0",
    });

    execFileSync("git", ["commit", "--allow-empty", "-m", "feat!: breaking change"], { cwd: dir, stdio: "ignore" });
    expect(parseKeyValues(String(runRelease(dir, ["next-version"]).stdout))).toMatchObject({
      bump: "major",
      version: "1.0.0",
    });
  });
});
