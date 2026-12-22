import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../../scripts/install-i18n-works.mjs", import.meta.url));

function runInstaller(dir: string, ...args: string[]): { output: string; status: null | number } {
  const result = spawnSync(process.execPath, [SCRIPT, "--dir", dir, ...args], { encoding: "utf8" });
  return { output: `${result.stdout}${result.stderr}`, status: result.status };
}

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-install-"));
});

afterEach(async () => {
  await rm(dir, { force: true, recursive: true });
});

describe("install-i18n-works config files", () => {
  it("adds .env.local to an existing .gitignore that lacks a trailing newline, and creates the env template", async () => {
    await writeFile(path.join(dir, "package.json"), JSON.stringify({ devDependencies: { vite: "^8.0.0" } }));
    await writeFile(path.join(dir, ".gitignore"), "node_modules");

    const { status } = runInstaller(dir, "--skip-install");

    expect(status).toBe(0);
    await expect(readFile(path.join(dir, ".gitignore"), "utf8")).resolves.toBe("node_modules\n.env.local\n");
    await expect(readFile(path.join(dir, ".env.local"), "utf8")).resolves.toContain("OPENAI_API_KEY=");
  });

  it("keeps an existing .env.local and does not touch .gitignore when .env files are already ignored", async () => {
    await writeFile(path.join(dir, "package.json"), JSON.stringify({ devDependencies: { vite: "^8.0.0" } }));
    await writeFile(path.join(dir, ".gitignore"), ".env*\n");
    await writeFile(path.join(dir, ".env.local"), "OPENAI_API_KEY=keep-me\n");

    runInstaller(dir, "--skip-install");

    await expect(readFile(path.join(dir, ".gitignore"), "utf8")).resolves.toBe(".env*\n");
    await expect(readFile(path.join(dir, ".env.local"), "utf8")).resolves.toBe("OPENAI_API_KEY=keep-me\n");
  });
});

describe("install-i18n-works framework detection", () => {
  it("wires the Svelte Vite plugin after i18n-works when Svelte is a dependency", async () => {
    await writeFile(path.join(dir, "package.json"), JSON.stringify({ devDependencies: { svelte: "^5.0.0" } }));

    const { output, status } = runInstaller(dir, "--skip-install");

    expect(status).toBe(0);
    expect(output).toContain("Framework: Svelte");
    expect(output).toContain('import { svelte } from "@sveltejs/vite-plugin-svelte";');
    expect(output).toContain("export default defineConfig({ plugins: [i18nWorks(), svelte()] });");
  });

  it("wires the Preact preset after i18n-works and detects Preact before React", async () => {
    await writeFile(
      path.join(dir, "package.json"),
      JSON.stringify({ dependencies: { preact: "^10.5.2", react: "^19.0.0" } }),
    );

    const { output, status } = runInstaller(dir, "--skip-install");

    expect(status).toBe(0);
    expect(output).toContain("Framework: Preact");
    expect(output).toContain('import preact from "@preact/preset-vite";');
    expect(output).toContain("export default defineConfig({ plugins: [i18nWorks(), preact()] });");
  });

  it("puts the plugin in astro.config.mjs under vite.plugins when Astro is a dependency", async () => {
    await writeFile(
      path.join(dir, "package.json"),
      JSON.stringify({ dependencies: { astro: "^5.0.0", react: "^19.0.0" } }),
    );

    const { output } = runInstaller(dir, "--skip-install");

    expect(output).toContain("Framework: Astro");
    expect(output).toContain("// astro.config.mjs");
    expect(output).toContain("export default defineConfig({ vite: { plugins: [i18nWorks()] } });");
  });
});

describe("install-i18n-works fallback and framework configs", () => {
  it("uses the plain Vite config when no supported framework is listed", async () => {
    await writeFile(path.join(dir, "package.json"), JSON.stringify({ devDependencies: { vite: "^8.0.0" } }));

    const { output } = runInstaller(dir, "--skip-install");

    expect(output).toContain("Framework: none detected");
    expect(output).toContain("export default defineConfig({ plugins: [i18nWorks()] });");
  });

  it("detects TanStack Start before React, keeps i18nWorks first, and notes the imports to install", async () => {
    await writeFile(
      path.join(dir, "package.json"),
      JSON.stringify({ dependencies: { "@tanstack/react-start": "1.170.1", react: "^19.2.0" } }),
    );

    const { output } = runInstaller(dir, "--skip-install");

    expect(output).toContain("Framework: TanStack Start");
    expect(output).toContain(
      "export default defineConfig({ plugins: [i18nWorks(), nitro(), tanstackStart(), viteReact()] });",
    );
    expect(output).toContain("Note: This snippet imports nitro and @vitejs/plugin-react");
  });

  it("detects React Router 8 before React and adds the app/ include to the config step", async () => {
    await writeFile(
      path.join(dir, "package.json"),
      JSON.stringify({
        dependencies: { react: "^19.3.0", "react-router": "^8.5.4" },
        devDependencies: { "@react-router/dev": "^8.5.4" },
      }),
    );

    const { output } = runInstaller(dir, "--skip-install");

    expect(output).toContain("Framework: React Router 8");
    expect(output).toContain("export default defineConfig({ plugins: [i18nWorks(), reactRouter()] });");
    expect(output).toContain('include: ["app/**/*.{ts,tsx,js,jsx}"],');
  });
});

describe("install-i18n-works Vue, AnalogJS, and Next.js", () => {
  it("detects Vue, AnalogJS, and Next.js with their adapter config snippets", async () => {
    await writeFile(path.join(dir, "package.json"), JSON.stringify({ dependencies: { vue: "^3.5.47" } }));
    const vueRes = runInstaller(dir, "--skip-install");

    expect(vueRes.output).toContain("Framework: Vue");
    expect(vueRes.output).toContain("export default defineConfig({ plugins: [i18nWorks(), vue()] });");
    expect(vueRes.output).toContain("@i18n-works/vue");

    await writeFile(
      path.join(dir, "package.json"),
      JSON.stringify({ dependencies: { "@analogjs/platform": "^3.1.0" } }),
    );
    const analogRes = runInstaller(dir, "--skip-install");

    expect(analogRes.output).toContain("Framework: AnalogJS");
    expect(analogRes.output).toContain('import i18nWorks from "@i18n-works/analog";');
    expect(analogRes.output).toContain("plugins: [analog(), angular(), i18nWorks()]");

    await writeFile(
      path.join(dir, "package.json"),
      JSON.stringify({ dependencies: { next: "^16.5.2", react: "^19.3.1" } }),
    );
    const nextRes = runInstaller(dir, "--skip-install");

    expect(nextRes.output).toContain("Framework: Next.js");
    expect(nextRes.output).toContain('import i18nWorks from "@i18n-works/next/turbopack";');
    expect(nextRes.output).toContain("export default { turbopack: i18nWorks() };");
  });
});

describe("install-i18n-works CMS packages", () => {
  it("installs the WordPress CMS package when requested", async () => {
    await writeFile(path.join(dir, "package.json"), JSON.stringify({ packageManager: "pnpm@10.12.1" }));

    const { output, status } = runInstaller(dir, "--cms", "wordpress", "--dry-run");

    expect(status).toBe(0);
    expect(output).toContain("Running: pnpm add -D i18n-works");
    expect(output).toContain("Running: pnpm add -D @i18n-works/cms-wordpress");
    expect(output).toContain("@i18n-works/cms-wordpress");
  });

  it("rejects unsupported CMS values", async () => {
    await writeFile(path.join(dir, "package.json"), JSON.stringify({ packageManager: "pnpm@10.12.1" }));

    const { output, status } = runInstaller(dir, "--cms", "drupal");

    expect(status).toBe(1);
    expect(output).toContain('Unknown CMS "drupal"');
  });
});

describe("install-i18n-works package manager and guards", () => {
  it("uses the packageManager field over the lockfile, and reports the install command", async () => {
    await writeFile(path.join(dir, "package.json"), JSON.stringify({ packageManager: "pnpm@9.0.0" }));
    await writeFile(path.join(dir, "pnpm-lock.yaml"), "");

    const { output, status } = runInstaller(dir, "--dry-run");

    expect(status).toBe(0);
    expect(output).toContain("Package manager: pnpm");
    expect(output).toContain("Running: pnpm add -D i18n-works");
    expect(existsSync(path.join(dir, ".env.local"))).toBeFalsy();
  });

  it("skips the install when the plugin is already listed", async () => {
    await writeFile(path.join(dir, "package.json"), JSON.stringify({ devDependencies: { "i18n-works": "^0.9.15" } }));

    const { output, status } = runInstaller(dir);

    expect(status).toBe(0);
    expect(output).toContain("i18n-works is already installed.");
    expect(output).not.toContain("Running:");
  });

  it("fails without a package.json and leaves the directory unchanged", async () => {
    const empty = path.join(dir, "missing");
    await mkdir(empty);

    const { output, status } = runInstaller(empty, "--skip-install");

    expect(status).toBe(1);
    expect(output).toContain("No package.json");
    expect(existsSync(path.join(empty, ".env.local"))).toBeFalsy();
  });
});
