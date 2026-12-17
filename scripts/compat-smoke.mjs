// Installs packed i18n-works tarballs into a throwaway consumer project and builds the apps named in --spec.
// Pass the umbrella tarball and @i18n-works/* tarballs together so npm never resolves them from the registry.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";

const translationPrefix = "[de] ";
const umbrellaName = "i18n-works";
const internalScope = "@i18n-works/";
const bundlerNames = ["esbuild", "rollup", "rspack", "webpack"];
const frameworkNames = ["astro", "svelte", "vue"];

function addTarball(dependencies, packed, packageName, tarballs) {
  const entry = packed.find((candidate) => candidate.name === packageName);
  if (!entry) throw new Error(`no ${packageName} tarball among ${tarballs.join(", ")}`);
  dependencies[packageName] = `file:${entry.path}`;
}

const disallowedExtra = [
  "bundler-bun",
  "bundler-parcel",
  "bundler-turbopack",
  "bundler-vite",
  "framework-analog",
  "framework-next",
];

function verifyInstalledPackages(root, spec) {
  const installed = new Set(readdirSync(join(root, "node_modules", "@i18n-works")));
  const disallowed = [
    ...disallowedExtra,
    ...frameworkNames.filter((name) => !spec[name]).map((name) => `framework-${name}`),
    ...bundlerNames.filter((name) => !spec[name]).map((name) => `bundler-${name}`),
  ];
  const unexpected = disallowed.filter((name) => installed.has(name));
  if (unexpected.length > 0) throw new Error(`unexpected @i18n-works packages installed: ${unexpected.join(", ")}`);
}

function writeText(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function run(command, args, cwd, env = {}) {
  execFileSync(command, args, { cwd, env: { ...process.env, ...env }, stdio: "inherit" });
}

function packageNameOf(tarball) {
  const manifest = execFileSync("tar", ["-xzOf", tarball, "package/package.json"], { encoding: "utf8" });
  return JSON.parse(manifest).name;
}

function installDependencies(root, spec, tarballs) {
  const packed = tarballs.map((path) => ({ name: packageNameOf(path), path: resolve(path) }));
  const umbrella = packed.find((entry) => entry.name === umbrellaName);
  if (!umbrella) throw new Error(`no ${umbrellaName} tarball among ${tarballs.join(", ")}`);
  const overrides = Object.fromEntries(
    packed.filter((entry) => entry.name.startsWith(internalScope)).map((entry) => [entry.name, `file:${entry.path}`]),
  );

  const dependencies = { [umbrellaName]: `file:${umbrella.path}` };
  for (const name of bundlerNames) {
    if (spec[name]) addTarball(dependencies, packed, `${internalScope}bundler-${name}`, tarballs);
  }
  for (const name of frameworkNames) {
    if (spec[name]) addTarball(dependencies, packed, `${internalScope}framework-${name}`, tarballs);
  }
  const peerMap = [
    ["vite", spec.vite],
    ["svelte", spec.svelte],
    ["@sveltejs/vite-plugin-svelte", spec.vitePluginSvelte],
    ["astro", spec.astro],
    ["@astrojs/compiler", spec.astroCompiler],
    ["esbuild", spec.esbuild],
    ["rollup", spec.rollup],
    ["@rollup/plugin-node-resolve", spec.rollup ? "16.0.3" : undefined],
    ["@rspack/core", spec.rspack],
    ["webpack", spec.webpack],
  ];
  for (const [name, range] of peerMap) {
    if (range) dependencies[name] = range;
  }

  writeText(
    join(root, "package.json"),
    JSON.stringify({ dependencies, name: "i18n-works-compat", overrides, private: true, type: "module" }, null, 2),
  );
  run("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], root);
  verifyInstalledPackages(root, spec);
}

const i18nConfig = `export default {
  locales: ["en", "de"],
  sourceLocale: "en",
  failOnMissingProvider: false,
};
`;

function writeViteApp(root, spec) {
  const app = join(root, "apps", "vite");
  const svelteImport = spec.svelte ? `import { svelte } from "@sveltejs/vite-plugin-svelte";\n` : "";
  const sveltePlugin = spec.svelte ? ", svelte()" : "";

  writeText(join(app, "i18n-works.config.js"), i18nConfig);
  writeText(
    join(app, "vite.config.mjs"),
    `import i18nWorks from "i18n-works/vite";\n${svelteImport}import { defineConfig } from "vite";\n\nexport default defineConfig({ build: { sourcemap: true }, plugins: [i18nWorks()${sveltePlugin}] });\n`,
  );
  writeText(join(app, "index.html"), `<div id="app"></div>\n<script type="module" src="/src/main.ts"></script>\n`);
  writeText(
    join(app, "src", "messages.ts"),
    `import { t } from "virtual:i18n-works";
export const greeting = (name: string): string => t("Hello {name}, welcome to plain TypeScript", { name });
export const fileSummary = (count: number): string => t("{count} files", { count });
`,
  );
  const badgeImport = spec.svelte ? `import { mount } from "svelte";\nimport Badge from "./Badge.svelte";\n` : "";
  const badgeMount = spec.svelte ? `\n  mount(Badge, { target: app });` : "";
  writeText(
    join(app, "src", "main.ts"),
    `import { fileSummary, greeting } from "./messages.ts";\n${badgeImport}\nconst app = document.querySelector<HTMLDivElement>("#app");\nif (app) {\n  app.innerHTML = \`<h1>\${greeting("Ada")}</h1><p>\${fileSummary(3)}</p>\`;${badgeMount}\n}\n`,
  );
  if (spec.svelte) {
    writeText(
      join(app, "src", "Badge.svelte"),
      `<script>\n  import { t } from "virtual:i18n-works";\n</script>\n\n<p>{t("Svelte badge for {count} items", { count: 2 })}</p>\n`,
    );
  }
  return app;
}

function writeAstroApp(root) {
  const app = join(root, "apps", "astro");
  writeText(join(app, "i18n-works.config.js"), i18nConfig);
  writeText(
    join(app, "astro.config.mjs"),
    `import i18nWorks from "i18n-works/vite";\nimport { defineConfig } from "astro/config";\nexport default defineConfig({ vite: { plugins: [i18nWorks()] } });\n`,
  );
  writeText(
    join(app, "src", "pages", "index.astro"),
    `---\nimport { t } from "virtual:i18n-works";\n---\n<html lang="en"><body><h1>{t("Astro page for {count} items", { count: 3 })}</h1></body></html>\n`,
  );
  return app;
}

const bundlerBuildScripts = {
  esbuild: `import i18nWorks from "@i18n-works/bundler-esbuild";
import * as esbuild from "esbuild";

await esbuild.build({
  entryPoints: ["src/main.js"],
  bundle: true,
  outfile: "dist/main.js",
  format: "esm",
  minify: true,
  sourcemap: true,
  plugins: [i18nWorks()],
});
`,
  rollup: `import i18nWorks from "@i18n-works/bundler-rollup";
import resolve from "@rollup/plugin-node-resolve";
import { rollup } from "rollup";

const bundle = await rollup({ input: "src/main.js", plugins: [i18nWorks(), resolve()] });
await bundle.write({ file: "dist/main.js", format: "es", inlineDynamicImports: true, sourcemap: true });
await bundle.close();
`,
  rspack: `import { fileURLToPath } from "node:url";
import i18nWorks from "@i18n-works/bundler-rspack";
import { rspack } from "@rspack/core";

const config = {
  context: process.cwd(),
  mode: "production",
  devtool: "source-map",
  entry: "./src/main.js",
  output: { filename: "main.js", path: fileURLToPath(new URL("./dist", import.meta.url)) },
  plugins: [i18nWorks()],
};
await new Promise((resolve, reject) => {
  rspack(config, (error, stats) => {
    if (error) reject(error);
    else if (stats.hasErrors()) reject(new Error(stats.toString("errors-only")));
    else resolve();
  });
});
`,
  webpack: `import { fileURLToPath } from "node:url";
import i18nWorks from "@i18n-works/bundler-webpack";
import webpack from "webpack";

const config = {
  context: process.cwd(),
  mode: "production",
  devtool: "source-map",
  entry: "./src/main.js",
  output: { filename: "main.js", path: fileURLToPath(new URL("./dist", import.meta.url)) },
  plugins: [i18nWorks()],
};
await new Promise((resolve, reject) => {
  webpack(config, (error, stats) => {
    if (error) reject(error);
    else if (stats.hasErrors()) reject(new Error(stats.toString("errors-only")));
    else resolve();
  });
});
`,
};

function writeBundlerApp(root, name) {
  const app = join(root, "apps", name);
  writeText(join(app, "i18n-works.config.js"), i18nConfig);
  writeText(
    join(app, "src", "main.js"),
    `import { t } from "virtual:i18n-works";\n\nconsole.log(t("Hello {name}, welcome to plain JavaScript", { name: "Ada" }));\nconsole.log(t("{count} files", { count: 3 }));\n`,
  );
  writeText(join(app, "build.mjs"), bundlerBuildScripts[name]);
  return app;
}

function bin(root, name) {
  return join(root, "node_modules", ".bin", name);
}

// Message IDs are random, so the German catalogue is seeded from the first build's registry, with a marker prefix.
function seedGermanCatalogue(app) {
  const registry = JSON.parse(readFileSync(join(app, ".i18n-works", "registry.json"), "utf8"));
  const messages = {};
  const sources = {};
  for (const entry of Object.values(registry.entries)) {
    messages[entry.id] = `${translationPrefix}${entry.source}`;
    sources[entry.id] = entry.source;
  }
  writeText(join(app, ".i18n-works", "locales", "de.json"), JSON.stringify({ messages, sources }, null, 2));
  return Object.values(sources);
}

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const file = join(dir, name);
    return statSync(file).isDirectory() ? listFiles(file) : [file];
  });
}

function readOutput(dir) {
  return listFiles(dir)
    .map((file) => readFileSync(file, "utf8"))
    .join("");
}

// Longest placeholder-free fragment of a source string, which survives build-time interpolation.
function literalFragment(source) {
  return source
    .split(/\{[^}]*\}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .toSorted((a, b) => b.length - a.length)[0];
}

// Every app source file must appear in some emitted source map, so the map chain survives the i18n-works transform.
function verifySourceMaps(app, sourceFiles) {
  const maps = listFiles(join(app, "dist")).filter((path) => path.endsWith(".map"));
  if (maps.length === 0) throw new Error(`${app}: no source map was emitted`);
  const sources = maps.flatMap((path) => JSON.parse(readFileSync(path, "utf8")).sources);
  for (const file of sourceFiles) {
    if (!sources.some((source) => source.endsWith(file))) throw new Error(`${app}: no source map lists ${file}`);
  }
}

// Astro's static page ships no JavaScript, so sourceFiles is null and there is no map to check.
function buildAndVerify(app, build, sourceFiles) {
  build({});
  const sources = seedGermanCatalogue(app);
  rmSync(join(app, "dist"), { force: true, recursive: true });
  build({ I18N_WORKS_LOCALE: "de" });
  const output = readOutput(join(app, "dist"));
  if (!output.includes(translationPrefix)) throw new Error(`${app}: German marker missing from output`);
  for (const source of sources) {
    const fragment = literalFragment(source);
    if (fragment && !output.includes(fragment)) throw new Error(`${app}: output lacks source "${fragment}"`);
  }
  if (sourceFiles) verifySourceMaps(app, sourceFiles);
}

export function main(args) {
  const { positionals, values } = parseArgs({ allowPositionals: true, args, options: { spec: { type: "string" } } });

  if (positionals.length === 0 || !values.spec) {
    console.error("Usage: compat-smoke.mjs <file.tgz> [<file.tgz> ...] --spec '<json peer ranges>'");
    return 2;
  }

  const spec = JSON.parse(values.spec);
  const root = mkdtempSync(join(tmpdir(), "i18n-works-compat-"));
  try {
    installDependencies(root, spec, positionals);
    if (spec.vite) {
      const app = writeViteApp(root, spec);
      buildAndVerify(app, (env) => run(bin(root, "vite"), ["build"], app, env), ["src/main.ts", "src/messages.ts"]);
    }
    if (spec.astro) {
      const app = writeAstroApp(root);
      buildAndVerify(app, (env) => run(bin(root, "astro"), ["build"], app, env), null);
    }
    for (const name of bundlerNames.filter((candidate) => spec[candidate])) {
      const app = writeBundlerApp(root, name);
      buildAndVerify(app, (env) => run("node", ["build.mjs"], app, env), ["src/main.js"]);
    }
    console.log(`compat-smoke ok: ${JSON.stringify(spec)}`);
    return 0;
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}
