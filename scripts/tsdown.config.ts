import { copyFile, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { visualizer } from "rollup-plugin-visualizer";
import type { VisualizerPlugin } from "rollup-plugin-visualizer";
import { defineConfig } from "tsdown";
import type { UserConfig } from "tsdown";

const REPO_ROOT = path.resolve(import.meta.dirname, "..");
const CLIENT_DTS_SOURCE = path.join(REPO_ROOT, "packages/runtime/client.d.ts");

function copyClientDts(pkgDir: string): Promise<void> {
  return copyFile(CLIENT_DTS_SOURCE, path.join(pkgDir, "dist/client.d.ts"));
}

function analyzerPlugins(): VisualizerPlugin[] {
  return process.env["ANALYZE"] !== undefined && process.env["ANALYZE"] !== ""
    ? [visualizer({ filename: "dist/bundle-stats.html", gzipSize: true, template: "treemap" })]
    : [];
}

function esmConfig(pkgDir: string, overrides: Partial<UserConfig> = {}): UserConfig {
  return {
    clean: true,
    cwd: pkgDir,
    dts: true,
    entry: ["src/index.ts"],
    failOnWarn: true,
    fixedExtension: false,
    format: "esm",
    minify: true,
    plugins: analyzerPlugins(),
    suppressWarnings: [/TypeScript Go is experimental/u],
    target: "node22.18",
    treeshake: true,
    unbundle: false,
    ...overrides,
  };
}

function cjsConfig(pkgDir: string, overrides: Partial<UserConfig> = {}): UserConfig {
  return {
    clean: false,
    cwd: pkgDir,
    dts: true,
    failOnWarn: true,
    fixedExtension: true,
    format: "cjs",
    minify: true,
    suppressWarnings: [/TypeScript Go is experimental/u, /We recommend using the ESM format instead of CommonJS/u],
    target: "node22.18",
    treeshake: true,
    unbundle: false,
    ...overrides,
  };
}

const RAW_IMAGES_BASE = "https://raw.githubusercontent.com/rand0mC0d3r/i18n-works/main/images/";

async function writeNpmReadme(pkgDir: string): Promise<void> {
  const source = await readFile(path.join(REPO_ROOT, "README.md"), "utf8");
  const rewritten = source
    .replaceAll('src="images/', `src="${RAW_IMAGES_BASE}`)
    .replaceAll('srcset="images/', `srcset="${RAW_IMAGES_BASE}`)
    .replaceAll("](images/", `](${RAW_IMAGES_BASE}`);
  await writeFile(path.join(pkgDir, "README.md"), rewritten, "utf8");
}

function umbrellaConfig(pkgDir: string): UserConfig {
  return esmConfig(pkgDir, {
    deps: { neverBundle: ["bun"] },
    entry: [
      "src/index.ts",
      "src/compiler.ts",
      "src/runtime.ts",
      "src/cli.ts",
      "src/cli/bin.ts",
      "src/vite.ts",
      "src/esbuild.ts",
      "src/rollup.ts",
      "src/webpack.ts",
      "src/rspack.ts",
      "src/bun.ts",
    ],
    async onSuccess(): Promise<void> {
      await Promise.all([
        copyClientDts(pkgDir),
        copyFile(path.join(REPO_ROOT, "llms.txt"), path.join(pkgDir, "llms.txt")),
        writeNpmReadme(pkgDir),
        copyFile(path.join(REPO_ROOT, "LICENSE"), path.join(pkgDir, "LICENSE")),
      ]);
    },
  });
}

function packageConfigFor(pkgName: string, pkgDir: string): UserConfig | UserConfig[] {
  switch (pkgName) {
    case "analog":
      return esmConfig(pkgDir, { onSuccess: () => copyClientDts(pkgDir) });
    case "cli":
      return esmConfig(pkgDir, { entry: ["src/index.ts", "src/bin.ts"] });
    case "cms-wordpress":
      return esmConfig(pkgDir, { target: "es2022", tsconfig: "tsconfig.build.json" });
    case "i18n-works":
      return umbrellaConfig(pkgDir);
    case "next":
      return [
        esmConfig(pkgDir, {
          entry: [
            "src/index.ts",
            "src/webpack.ts",
            "src/turbopack.ts",
            "src/next-loader.ts",
            "src/runtime.ts",
            "src/virtual-runtime.ts",
          ],
          onSuccess: () => copyClientDts(pkgDir),
        }),
        cjsConfig(pkgDir, { deps: { neverBundle: ["./index.js"] }, entry: ["src/loader.ts", "src/runtime-loader.ts"] }),
      ];
    case "parcel":
      return [
        esmConfig(pkgDir, { onSuccess: () => copyClientDts(pkgDir) }),
        cjsConfig(pkgDir, { entry: ["src/resolver.ts", "src/transformer.ts"] }),
      ];
    case "runtime":
      return esmConfig(pkgDir, {
        onSuccess: () => copyClientDts(pkgDir),
        target: "es2022",
        tsconfig: "tsconfig.build.json",
      });
    default:
      return esmConfig(pkgDir);
  }
}

export default defineConfig(() => {
  const pkgDir = process.cwd();
  return packageConfigFor(path.basename(pkgDir), pkgDir);
});
