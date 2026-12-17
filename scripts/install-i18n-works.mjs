#!/usr/bin/env node
// Installs i18n-works into the project in the current directory.
// Self-contained (Node.js built-ins only) so it can be copied into any repository or handed to an AI agent.
//
// Usage:
//   node install-i18n-works.mjs [--dir <path>] [--dry-run] [--skip-install] [--cms wordpress]
//
// Steps:
//   1. Detects the package manager from the packageManager field or the lockfile.
//   2. Adds the plugin as a dev dependency, unless it is already listed.
//   3. Makes sure .gitignore ignores .env.local, and creates a template .env.local if missing.
//   4. Detects the framework (Astro, AnalogJS, Next.js, Svelte, Vue, Solid, Preact, TanStack Start, React Router 8 or React) and prints the config snippet to apply. The config is not edited automatically.

import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const PACKAGE_NAME = "i18n-works";
const CMS_PACKAGES = {
  wordpress: "@i18n-works/cms-wordpress",
};
const ENV_FILE = ".env.local";
const ENV_TEMPLATE = `# Provider keys for ${PACKAGE_NAME}. Keep this file out of git.
OPENAI_API_KEY=
ANTHROPIC_API_KEY=
GEMINI_API_KEY=
`;
// Patterns that already keep .env.local out of git.
const ENV_IGNORE_PATTERNS = [".env.local", ".env*", ".env.*"];
const INSTALL_COMMANDS = {
  bun: ["bun", ["add", "-D", PACKAGE_NAME]],
  pnpm: ["pnpm", ["add", "-D", PACKAGE_NAME]],
  yarn: ["yarn", ["add", "-D", PACKAGE_NAME]],
  npm: ["npm", ["install", "-D", PACKAGE_NAME]],
};
const LOCKFILES = [
  ["bun.lock", "bun"],
  ["bun.lockb", "bun"],
  ["pnpm-lock.yaml", "pnpm"],
  ["yarn.lock", "yarn"],
  ["package-lock.json", "npm"],
];
// Checked in order so meta-frameworks win over plain React/Vite. `plugins` are Vite plugins placed after i18nWorks().
const FRAMEWORKS = [
  { dependency: "astro", name: "Astro", note: "Install @i18n-works/astro and @astrojs/compiler for .astro files." },
  { dependency: "@analogjs/platform", name: "AnalogJS", note: "Install @i18n-works/analog for AnalogJS / Angular." },
  {
    dependency: "next",
    include: 'include: ["app/**/*.{ts,tsx,js,jsx}", "pages/**/*.{ts,tsx,js,jsx}"],',
    name: "Next.js",
    note: "Install @i18n-works/next (uses Turbopack by default, or withI18nWorks() for --webpack).",
  },
  {
    dependency: "svelte",
    name: "Svelte",
    note: "Install @i18n-works/svelte for .svelte files.",
    plugins: [{ importLine: 'import { svelte } from "@sveltejs/vite-plugin-svelte";', call: "svelte()" }],
  },
  {
    dependency: "vue",
    name: "Vue",
    note: "Install @i18n-works/vue for .vue files.",
    plugins: [{ importLine: 'import vue from "@vitejs/plugin-vue";', call: "vue()" }],
  },
  {
    dependency: "solid-js",
    name: "Solid",
    plugins: [{ importLine: 'import solid from "vite-plugin-solid";', call: "solid()" }],
  },
  {
    dependency: "preact",
    name: "Preact",
    plugins: [{ importLine: 'import preact from "@preact/preset-vite";', call: "preact()" }],
  },
  {
    dependency: "@tanstack/react-start",
    name: "TanStack Start",
    plugins: [
      { importLine: 'import { nitro } from "nitro/vite";', call: "nitro()" },
      { importLine: 'import { tanstackStart } from "@tanstack/react-start/plugin/vite";', call: "tanstackStart()" },
      { importLine: 'import viteReact from "@vitejs/plugin-react";', call: "viteReact()" },
    ],
    note: "This snippet imports nitro and @vitejs/plugin-react, so install both first.",
  },
  {
    dependency: "@react-router/dev",
    name: "React Router 8",
    plugins: [{ importLine: 'import { reactRouter } from "@react-router/dev/vite";', call: "reactRouter()" }],
    include: 'include: ["app/**/*.{ts,tsx,js,jsx}"],',
  },
  {
    dependency: "react",
    name: "React",
    plugins: [{ importLine: 'import react from "@vitejs/plugin-react";', call: "react()" }],
  },
];

/** Returns the config snippet for step 2. */
function configSnippet(framework) {
  if (framework?.dependency === "next") {
    return [
      "// next.config.mjs",
      'import i18nWorks from "@i18n-works/next/turbopack";',
      "",
      "export default { turbopack: i18nWorks() };",
    ].join("\n");
  }
  if (framework?.dependency === "@analogjs/platform") {
    return [
      "// vite.config.ts",
      'import analog from "@analogjs/platform";',
      'import angular from "@analogjs/vite-plugin-angular";',
      'import i18nWorks from "@i18n-works/analog";',
      'import { defineConfig } from "vite";',
      "",
      "export default defineConfig({ plugins: [analog(), angular(), i18nWorks()] });",
    ].join("\n");
  }
  const plugins = ["i18nWorks()"];
  const imports = [`import i18nWorks from "${PACKAGE_NAME}/vite";`];
  if (framework?.dependency === "astro") {
    return [
      "// astro.config.mjs",
      'import { defineConfig } from "astro/config";',
      ...imports,
      "",
      `export default defineConfig({ vite: { plugins: [${plugins.join(", ")}] } });`,
    ].join("\n");
  }
  if (framework?.plugins !== undefined) {
    imports.unshift(...framework.plugins.map((plugin) => plugin.importLine));
    plugins.push(...framework.plugins.map((plugin) => plugin.call));
  }
  return [
    "// vite.config.ts",
    'import { defineConfig } from "vite";',
    ...imports,
    "",
    `export default defineConfig({ plugins: [${plugins.join(", ")}] });`,
  ].join("\n");
}

/** Returns the next steps for the user or their AI agent, with the config for the detected framework. */
function nextSteps(framework, cms) {
  const snippet = configSnippet(framework)
    .split("\n")
    .map((line) => (line === "" ? "" : `       ${line}`))
    .join("\n");
  const include = framework?.include === undefined ? "" : `\n           ${framework.include}`;
  const note = framework?.note === undefined ? "" : `\n\n       Note: ${framework.note}`;
  const cmsStep =
    cms === "wordpress"
      ? `\n  5. For WordPress REST content, install @i18n-works/cms-wordpress and use createWordPressRestClient.`
      : "";
  return `
Next steps (for you or your AI agent):
  1. Create i18n-works.config.js next to vite.config with the plugin options as the default export. Keys are read from .env.local:

       import { loadEnv } from "vite";
       import { hosted, HostedService } from "${PACKAGE_NAME}";

       export default ({ mode }) => {
         const env = loadEnv(mode, process.cwd(), "");
         return {
           locales: ["en", "de"],
           sourceLocale: "en",${include}
           provider: { openai: hosted(HostedService.OpenAI, env.OPENAI_API_KEY) },
         };
       };

  2. Add the plugin to your config. It takes no arguments and goes before the framework plugin:

${snippet}${note}

  3. Fill in a key in .env.local, then run "vite build" to generate .i18n-works/.
  4. Commit .i18n-works/ so existing translations are reused.
  Full reference: node_modules/${PACKAGE_NAME}/llms.txt${cmsStep}
`;
}

/** Returns the first supported framework that the project lists as a dependency, or undefined. */
export function detectFramework(pkg) {
  return FRAMEWORKS.find(({ dependency }) => hasDependency(pkg, dependency));
}

/** Returns the package manager named by the packageManager field, else the one whose lockfile exists, else npm. */
export function detectPackageManager(pkg, fileNames) {
  const declared = typeof pkg.packageManager === "string" ? pkg.packageManager.split("@")[0] : undefined;
  if (declared !== undefined && Object.hasOwn(INSTALL_COMMANDS, declared)) return declared;
  const lockfile = LOCKFILES.find(([file]) => fileNames.includes(file));
  return lockfile ? lockfile[1] : "npm";
}

/** True when the plugin or Vite is listed in dependencies or devDependencies. */
function hasDependency(pkg, name) {
  return [pkg.dependencies, pkg.devDependencies].some((deps) => deps !== undefined && Object.hasOwn(deps, name));
}

/** Returns the package-install command for a package manager and package name. */
function packageInstallCommand(packageManager, packageName) {
  const commands = {
    bun: ["bun", ["add", "-D", packageName]],
    pnpm: ["pnpm", ["add", "-D", packageName]],
    yarn: ["yarn", ["add", "-D", packageName]],
    npm: ["npm", ["install", "-D", packageName]],
  };
  return commands[packageManager];
}

/** Parses the command-line options. Unknown options and a missing --dir value are errors. */
function parseArgs(argv) {
  const options = { cms: undefined, dir: undefined, dryRun: false, skipInstall: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") options.dryRun = true;
    else if (arg === "--skip-install") options.skipInstall = true;
    else if (arg === "--cms" && argv[i + 1] !== undefined) options.cms = argv[++i];
    else if (arg === "--dir" && argv[i + 1] !== undefined) options.dir = argv[++i];
    else throw new Error(`Unknown or incomplete option: ${arg}`);
  }
  if (options.cms !== undefined && !Object.hasOwn(CMS_PACKAGES, options.cms)) {
    throw new Error(`Unknown CMS "${options.cms}". Supported CMS values: wordpress.`);
  }
  return options;
}

/**
 * Installs the plugin into the project at `options.dir` (default: the current directory).
 *
 * @returns The process exit code: 0 on success, 1 on failure.
 */
export function main(argv, { log = console.log, error = console.error } = {}) {
  let options;
  try {
    options = parseArgs(argv);
  } catch (caught) {
    error(caught.message);
    return 1;
  }
  const root = path.resolve(options.dir ?? ".");
  const pkgPath = path.join(root, "package.json");
  if (!existsSync(pkgPath)) {
    error(`No package.json in ${root}. Run this from the project root or pass --dir <path>.`);
    return 1;
  }
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  const packageManager = detectPackageManager(pkg, readdirSync(root));
  const framework = detectFramework(pkg);
  const install = INSTALL_COMMANDS[packageManager];
  log(`Project: ${root}`);
  log(`Package manager: ${packageManager}`);
  log(`Framework: ${framework?.name ?? "none detected"}`);
  if (!hasDependency(pkg, "vite")) log("Warning: vite is not in package.json. Vite builds need Vite 4.4 or newer.");

  if (hasDependency(pkg, PACKAGE_NAME)) {
    log(`${PACKAGE_NAME} is already installed.`);
  } else if (options.skipInstall) {
    log("Skipping install (--skip-install).");
  } else {
    log(`Running: ${install[0]} ${install[1].join(" ")}`);
    if (!options.dryRun) {
      const result = spawnSync(install[0], install[1], {
        cwd: root,
        stdio: "inherit",
        shell: process.platform === "win32",
      });
      if (result.status !== 0) {
        error(`Install failed (${result.error?.message ?? `exit ${result.status}`}).`);
        return 1;
      }
    }
  }

  if (options.cms !== undefined) {
    const cmsPackage = CMS_PACKAGES[options.cms];
    if (hasDependency(pkg, cmsPackage)) {
      log(`${cmsPackage} is already installed.`);
    } else if (options.skipInstall) {
      log(`Skipping CMS install (${cmsPackage}, --skip-install).`);
    } else {
      const cmsInstall = packageInstallCommand(packageManager, cmsPackage);
      log(`Running: ${cmsInstall[0]} ${cmsInstall[1].join(" ")}`);
      if (!options.dryRun) {
        const result = spawnSync(cmsInstall[0], cmsInstall[1], {
          cwd: root,
          stdio: "inherit",
          shell: process.platform === "win32",
        });
        if (result.status !== 0) {
          error(`CMS install failed (${result.error?.message ?? `exit ${result.status}`}).`);
          return 1;
        }
      }
    }
  }

  const gitignorePath = path.join(root, ".gitignore");
  const gitignore = existsSync(gitignorePath) ? readFileSync(gitignorePath, "utf8") : "";
  const ignoresEnv = gitignore.split(/\r?\n/).some((line) => ENV_IGNORE_PATTERNS.includes(line.trim()));
  if (ignoresEnv) {
    log(".gitignore already ignores .env files.");
  } else {
    log(`Adding ${ENV_FILE} to .gitignore`);
    if (!options.dryRun) {
      const separator = gitignore === "" || gitignore.endsWith("\n") ? "" : "\n";
      appendFileSync(gitignorePath, `${separator}${ENV_FILE}\n`);
    }
  }

  const envPath = path.join(root, ENV_FILE);
  if (existsSync(envPath)) {
    log(`${ENV_FILE} exists and is left unchanged.`);
  } else {
    log(`Creating ${ENV_FILE} with empty key variables`);
    if (!options.dryRun) writeFileSync(envPath, ENV_TEMPLATE, { mode: 0o600 });
  }

  log(options.dryRun ? "Dry run: no changes were made." : "Done.");
  log(nextSteps(framework, options.cms));
  return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
