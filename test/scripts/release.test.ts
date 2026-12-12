import { spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../../.github/scripts/release.ts", import.meta.url));

let dir: string;

async function writePackageFixture(dir: string): Promise<void> {
  await mkdir(path.join(dir, "packages/framework-next"), { recursive: true });
  await mkdir(path.join(dir, ".github/scripts"), { recursive: true });
  await cp(SCRIPT, path.join(dir, ".github/scripts/release.ts"));

  await writeFile(
    path.join(dir, "package.json"),
    JSON.stringify({
      dependencies: { "@i18n-works/framework-next": "0.1.49", "@i18n-works/runtime": "0.1.49" },
      version: "0.1.49",
    }),
  );
  await writeFile(
    path.join(dir, "packages/framework-next/package.json"),
    JSON.stringify({
      dependencies: { "@i18n-works/bundler-webpack": "0.1.49", "@i18n-works/runtime": "0.1.49" },
      name: "@i18n-works/framework-next",
      peerDependencies: { "@i18n-works/framework-vue": "0.1.49", next: ">=15.0.0" },
      version: "0.1.49",
    }),
  );
}

async function readManifest(file: string): Promise<{
  dependencies: Record<string, string>;
  peerDependencies?: Record<string, string>;
  repository?: { directory?: string; type: string; url: string };
  version: string;
}> {
  return JSON.parse(await readFile(file, "utf8")) as {
    dependencies: Record<string, string>;
    peerDependencies?: Record<string, string>;
    repository?: { directory?: string; type: string; url: string };
    version: string;
  };
}

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-release-"));
});

afterEach(async () => {
  await rm(dir, { force: true, recursive: true });
});

describe("release set-version", () => {
  it("updates every workspace package, including framework-next", async () => {
    await writePackageFixture(dir);

    const result = spawnSync(
      process.execPath,
      [path.join(dir, ".github/scripts/release.ts"), "set-version", "0.1.50"],
      {
        cwd: dir,
        encoding: "utf8",
      },
    );

    expect(result.status).toBe(0);
    const root = await readManifest(path.join(dir, "package.json"));
    const frameworkNext = await readManifest(path.join(dir, "packages/framework-next/package.json"));
    expect(root.version).toBe("0.1.50");
    expect(root.dependencies).toStrictEqual({
      "@i18n-works/framework-next": "0.1.50",
      "@i18n-works/runtime": "0.1.50",
    });
    expect(frameworkNext.version).toBe("0.1.50");
    expect(frameworkNext.dependencies).toStrictEqual({
      "@i18n-works/bundler-webpack": "0.1.50",
      "@i18n-works/runtime": "0.1.50",
    });
    expect(frameworkNext.peerDependencies).toStrictEqual({
      "@i18n-works/framework-vue": "0.1.50",
      next: ">=15.0.0",
    });
    expect(frameworkNext.repository).toStrictEqual({
      directory: "packages/framework-next",
      type: "git",
      url: "git+https://github.com/rand0mC0d3r/i18n-works.git",
    });
  });
});
