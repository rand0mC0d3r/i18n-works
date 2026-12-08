// Installs the packed i18n-works tarballs into a throwaway consumer project with the given peer ranges.
// Builds a small Vite app, plus an Astro app when the spec includes astro.
// Checks that German translations reach the output. Invoked by the compatibility workflow with
// `node --input-type=module -e "import { main } from './scripts/compat-smoke.mjs'; ..."`.
// Pass the umbrella tarball and the @i18n-works/* tarballs together, so the consumer never resolves them from the registry.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";

const translationPrefix = "[de] ";
const umbrellaName = "i18n-works";
const internalScope = "@i18n-works/";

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
  if (!umbrella) {
    throw new Error(`no ${umbrellaName} tarball among ${tarballs.join(", ")}`);
  }
  const overrides = Object.fromEntries(
    packed.filter((entry) => entry.name.startsWith(internalScope)).map((entry) => [entry.name, `file:${entry.path}`]),
  );

  const dependencies = { [umbrellaName]: `file:${umbrella.path}` };
  const add = (name, range) => {
    if (range) dependencies[name] = range;
  };
  add("vite", spec.vite);
  add("rolldown", spec.rolldown);
  add("svelte", spec.svelte);
  add("@sveltejs/vite-plugin-svelte", spec.vitePluginSvelte);
  add("astro", spec.astro);
  add("@astrojs/compiler", spec.astroCompiler);

  writeText(
    join(root, "package.json"),
    JSON.stringify({ dependencies, name: "i18n-works-compat", overrides, private: true, type: "module" }, null, 2),
  );
  run("npm", ["install", "--no-audit", "--no-fund", "--loglevel=error"], root);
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
    `import i18nWorks from "i18n-works";\n${svelteImport}import { defineConfig } from "vite";\n\nexport default defineConfig({ plugins: [i18nWorks()${sveltePlugin}] });\n`,
  );
  writeText(join(app, "index.html"), `<div id="app"></div>\n<script type="module" src="/src/main.ts"></script>\n`);
  writeText(
    join(app, "src", "messages.ts"),
    `import { t } from "virtual:i18n-works";

export function greeting(name: string): string {
  return t("Hello {name}, welcome to plain TypeScript", { name });
}

export function fileSummary(count: number): string {
  return t("{count} files", { count });
}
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
    `import i18nWorks from "i18n-works";\nimport { defineConfig } from "astro/config";\n\nexport default defineConfig({ vite: { plugins: [i18nWorks()] } });\n`,
  );
  writeText(
    join(app, "src", "pages", "index.astro"),
    `---\nimport { t } from "virtual:i18n-works";\n---\n<html lang="en">\n  <body>\n    <h1>{t("Astro page for {count} items", { count: 3 })}</h1>\n  </body>\n</html>\n`,
  );
  return app;
}

function bin(root, name) {
  return join(root, "node_modules", ".bin", name);
}

// The registry assigns random msg_ IDs to new messages, so the German catalogue is seeded from the
// Registry written by the first build. Each translation carries a marker prefix to prove it was used.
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

function readOutput(dir) {
  let text = "";
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    text += statSync(path).isDirectory() ? readOutput(path) : readFileSync(path, "utf8");
  }
  return text;
}

// The longest placeholder-free fragment of a source string, which survives interpolation at build time.
function literalFragment(source) {
  return source
    .split(/\{[^}]*\}/)
    .map((part) => part.trim())
    .filter(Boolean)
    .toSorted((a, b) => b.length - a.length)[0];
}

function buildAndVerify(root, app, binName) {
  run(bin(root, binName), ["build"], app);
  const sources = seedGermanCatalogue(app);
  run(bin(root, binName), ["build"], app, { I18N_WORKS_LOCALE: "de" });

  const output = readOutput(join(app, "dist"));
  if (!output.includes(translationPrefix)) {
    throw new Error(`${app}: German translation marker missing from dist output`);
  }
  for (const source of sources) {
    const fragment = literalFragment(source);
    if (fragment && !output.includes(fragment)) {
      throw new Error(`${app}: no output contains the source fragment "${fragment}"`);
    }
  }
}

export function main(args) {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    args,
    options: {
      spec: { type: "string" },
    },
  });

  if (positionals.length === 0 || !values.spec) {
    console.error("Usage: compat-smoke.mjs <file.tgz> [<file.tgz> ...] --spec '<json peer ranges>'");
    return 2;
  }

  const spec = JSON.parse(values.spec);
  const root = mkdtempSync(join(tmpdir(), "i18n-works-compat-"));
  try {
    installDependencies(root, spec, positionals);
    buildAndVerify(root, writeViteApp(root, spec), "vite");
    if (spec.astro) {
      buildAndVerify(root, writeAstroApp(root), "astro");
    }
    console.log(`compat-smoke ok: ${JSON.stringify(spec)}`);
    return 0;
  } finally {
    rmSync(root, { force: true, recursive: true });
  }
}
