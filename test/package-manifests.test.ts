import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));

interface PackageManifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  version: string;
}

async function readManifest(relativePath: string): Promise<PackageManifest> {
  const raw = await readFile(path.join(REPO_ROOT, relativePath), "utf8");
  return JSON.parse(raw) as PackageManifest;
}

function internalEntries(record: Record<string, string> | undefined): [string, string][] {
  return Object.entries(record ?? {}).filter(([name]) => name.startsWith("@i18n-works/"));
}

describe("package manifests", () => {
  it("keeps framework packages and non-Vite bundlers out of root dependencies", async () => {
    const root = await readManifest("package.json");
    const deps = Object.keys(root.dependencies ?? {});
    expect(deps.filter((name) => name.startsWith("@i18n-works/framework-"))).toStrictEqual([]);
    expect(deps.filter((name) => name.startsWith("@i18n-works/bundler-"))).toStrictEqual(["@i18n-works/bundler-vite"]);
  });

  it("keeps framework adapters out of unplugin dependencies and marks them as optional peers", async () => {
    const unplugin = await readManifest("packages/unplugin/package.json");
    const deps = Object.keys(unplugin.dependencies ?? {});
    const peers = Object.keys(unplugin.peerDependencies ?? {});
    expect(deps.filter((name) => name.startsWith("@i18n-works/framework-"))).toStrictEqual([]);
    expect(peers).toStrictEqual([
      "@i18n-works/framework-astro",
      "@i18n-works/framework-svelte",
      "@i18n-works/framework-vue",
    ]);
    for (const peer of peers) {
      expect(unplugin.peerDependenciesMeta?.[peer]?.optional).toBe(true);
    }
  });

  it("pins internal @i18n-works/* dependencies to the manifest version", async () => {
    const root = await readManifest("package.json");
    const unplugin = await readManifest("packages/unplugin/package.json");
    for (const manifest of [root, unplugin]) {
      const pins = [
        ...internalEntries(manifest.dependencies),
        ...internalEntries(manifest.devDependencies),
        ...internalEntries(manifest.peerDependencies),
      ];
      for (const [, version] of pins) {
        expect(version).toBe(manifest.version);
      }
    }
  });
});
