import { BUN_SERVE_TS, BUN_SETUP_SH, SERVE_MJS } from "./bundler-serve";
import { buildDomAppSource } from "./dom-app";
import { REACT_EXAMPLE_STYLES } from "./react-styles";
import { buildCatalogFiles, buildI18nConfig, buildTasksJson, EXAMPLE_LOCALES, NODE22_SETUP_SH } from "./shared";
import type { ExampleKey, GeneratedExample } from "./types";

function buildBundlerHtml(title: string, scriptTag: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <link rel="stylesheet" href="/styles.css" />
  </head>
  <body>
    <div id="root"></div>
    ${scriptTag}
  </body>
</html>
`;
}

interface BundlerSpec {
  buildCommand: string;
  configFiles: Record<string, string>;
  description: string;
  devCommand: string;
  devDependencies: Record<string, string>;
  entryFile: string;
  eyebrow: string;
  key: ExampleKey;
  pkgScripts: Record<string, string>;
  pluginPkg: string;
  scriptTag: string;
  setupSh?: string;
  title: string;
}

async function createBundlerExample(version: string, spec: BundlerSpec): Promise<GeneratedExample> {
  const mainJs = buildDomAppSource({ eyebrow: spec.eyebrow });
  const catalogs = await buildCatalogFiles({ "src/main.js": mainJs });
  const pkg = JSON.stringify(
    {
      dependencies: { "i18n-works": `^${version}`, [spec.pluginPkg]: `^${version}` },
      devDependencies: spec.devDependencies,
      name: `i18n-works-${spec.key}-preview`,
      private: true,
      scripts: spec.pkgScripts,
      type: "module",
      version: "0.0.0",
    },
    null,
    2,
  );
  return {
    buildCommand: spec.buildCommand,
    description: spec.description,
    devCommand: spec.devCommand,
    entryFile: spec.entryFile,
    files: {
      ".codesandbox/setup.sh": spec.setupSh ?? NODE22_SETUP_SH,
      ".codesandbox/tasks.json": buildTasksJson({ devCommand: spec.devCommand, port: 5173 }),
      ...catalogs,
      ...spec.configFiles,
      "i18n-works.config.js": buildI18nConfig(),
      "index.html": buildBundlerHtml(spec.title, spec.scriptTag),
      "package.json": `${pkg}\n`,
      "src/main.js": mainJs,
      "styles.css": REACT_EXAMPLE_STYLES,
    },
    key: spec.key,
    locales: EXAMPLE_LOCALES,
    port: 5173,
    setupCommand: "bash .codesandbox/setup.sh",
    tags: ["bundler", "docs", "i18n-works", spec.key],
    title: spec.title,
    version,
  };
}

export function generateEsbuildExample(version: string): Promise<GeneratedExample> {
  return createBundlerExample(version, {
    buildCommand: "npm run build",
    configFiles: {
      "build.mjs": `import i18nWorks from "@i18n-works/bundler-esbuild";
import * as esbuild from "esbuild";

await esbuild.build({
  bundle: true,
  entryPoints: ["src/main.js"],
  format: "esm",
  minify: true,
  outfile: "dist/main.js",
  plugins: [i18nWorks()],
});
`,
      "serve.mjs": SERVE_MJS,
    },
    description: "Generated esbuild example running i18n-works with live runtime locale switching.",
    devCommand: "npm run dev",
    devDependencies: { esbuild: "0.28.2" },
    entryFile: "/build.mjs",
    eyebrow: "esbuild live example",
    key: "esbuild",
    pkgScripts: { build: "node build.mjs", dev: "node build.mjs && node serve.mjs" },
    pluginPkg: "@i18n-works/bundler-esbuild",
    scriptTag: '<script type="module" src="/dist/main.js"></script>',
    title: "i18n-works — esbuild live example",
  });
}

export function generateRollupExample(version: string): Promise<GeneratedExample> {
  return createBundlerExample(version, {
    buildCommand: "npm run build",
    configFiles: {
      "rollup.config.mjs": `import i18nWorks from "@i18n-works/bundler-rollup";
import resolve from "@rollup/plugin-node-resolve";

export default {
  input: "src/main.js",
  output: { file: "dist/main.js", format: "es", inlineDynamicImports: true },
  plugins: [i18nWorks(), resolve()],
};
`,
      "serve.mjs": SERVE_MJS,
    },
    description: "Generated Rollup example running i18n-works with live runtime locale switching.",
    devCommand: "npm run dev",
    devDependencies: { "@rollup/plugin-node-resolve": "^16.1.0", rollup: "^4.71.0" },
    entryFile: "/rollup.config.mjs",
    eyebrow: "Rollup live example",
    key: "rollup",
    pkgScripts: { build: "rollup -c rollup.config.mjs", dev: "rollup -c rollup.config.mjs && node serve.mjs" },
    pluginPkg: "@i18n-works/bundler-rollup",
    scriptTag: '<script type="module" src="/dist/main.js"></script>',
    title: "i18n-works — Rollup live example",
  });
}

export function generateWebpackExample(version: string): Promise<GeneratedExample> {
  return createBundlerExample(version, {
    buildCommand: "npm run build",
    configFiles: {
      "serve.mjs": SERVE_MJS,
      "webpack.config.mjs": `import { fileURLToPath } from "node:url";
import i18nWorks from "@i18n-works/bundler-webpack";

export default {
  entry: "./src/main.js",
  mode: "production",
  output: {
    clean: true,
    filename: "main.js",
    path: fileURLToPath(new URL("./dist", import.meta.url)),
    publicPath: "/dist/",
  },
  plugins: [i18nWorks()],
};
`,
    },
    description: "Generated webpack example running i18n-works with live runtime locale switching.",
    devCommand: "npm run dev",
    devDependencies: { webpack: "5.113.0", "webpack-cli": "7.3.3" },
    entryFile: "/webpack.config.mjs",
    eyebrow: "webpack live example",
    key: "webpack",
    pkgScripts: {
      build: "webpack --config webpack.config.mjs",
      dev: "webpack --config webpack.config.mjs && node serve.mjs",
    },
    pluginPkg: "@i18n-works/bundler-webpack",
    scriptTag: '<script defer src="/dist/main.js"></script>',
    title: "i18n-works — webpack live example",
  });
}

export function generateRspackExample(version: string): Promise<GeneratedExample> {
  return createBundlerExample(version, {
    buildCommand: "npm run build",
    configFiles: {
      "rspack.config.mjs": `import { fileURLToPath } from "node:url";
import i18nWorks from "@i18n-works/bundler-rspack";

export default {
  entry: "./src/main.js",
  mode: "production",
  output: {
    clean: true,
    filename: "main.js",
    path: fileURLToPath(new URL("./dist", import.meta.url)),
    publicPath: "/dist/",
  },
  plugins: [i18nWorks()],
};
`,
      "serve.mjs": SERVE_MJS,
    },
    description: "Generated rspack example running i18n-works with live runtime locale switching.",
    devCommand: "npm run dev",
    devDependencies: { "@rspack/cli": "2.3.7", "@rspack/core": "2.3.7" },
    entryFile: "/rspack.config.mjs",
    eyebrow: "rspack live example",
    key: "rspack",
    pkgScripts: { build: "rspack build", dev: "rspack build && node serve.mjs" },
    pluginPkg: "@i18n-works/bundler-rspack",
    scriptTag: '<script defer src="/dist/main.js"></script>',
    title: "i18n-works — rspack live example",
  });
}

export function generateBunExample(version: string): Promise<GeneratedExample> {
  return createBundlerExample(version, {
    buildCommand: "bash -c 'export PATH=\"$HOME/.bun/bin:$PATH\"; bun build.ts'",
    configFiles: {
      "build.ts": `import i18nWorks from "@i18n-works/bundler-bun";

const result = await Bun.build({
  entrypoints: ["src/main.js"],
  format: "esm",
  minify: true,
  outdir: "dist",
  plugins: [i18nWorks()],
});

if (!result.success) {
  for (const log of result.logs) console.error(log);
  process.exit(1);
}
`,
      "serve.ts": BUN_SERVE_TS,
    },
    description: "Generated Bun.build example running i18n-works with live runtime locale switching.",
    devCommand: "bash -c 'export PATH=\"$HOME/.bun/bin:$PATH\"; bun build.ts && bun serve.ts'",
    devDependencies: { "@types/bun": "^1.3.0" },
    entryFile: "/build.ts",
    eyebrow: "Bun.build live example",
    key: "bun",
    pkgScripts: { build: "bun build.ts", dev: "bun build.ts && bun serve.ts" },
    pluginPkg: "@i18n-works/bundler-bun",
    scriptTag: '<script type="module" src="/dist/main.js"></script>',
    setupSh: BUN_SETUP_SH,
    title: "i18n-works — Bun.build live example",
  });
}
