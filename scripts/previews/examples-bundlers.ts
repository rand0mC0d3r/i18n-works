import { buildDomAppSource } from "./dom-app";
import { REACT_EXAMPLE_STYLES } from "./react-styles";
import { buildCatalogFiles, buildI18nConfig, EXAMPLE_LOCALES, previewPathFor } from "./shared";
import type { ExampleKey, GeneratedExample } from "./types";

function buildBundlerHtml(title: string, scriptTag: string): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <link rel="stylesheet" href="./styles.css" />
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
  devDependencies: Record<string, string>;
  entryFile: string;
  exampleDir: string;
  eyebrow: string;
  key: ExampleKey;
  pkgScripts: Record<string, string>;
  pluginPkg: string;
  scriptTag: string;
  staticAssets?: readonly string[];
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
    entryFile: spec.entryFile,
    exampleDir: spec.exampleDir,
    files: {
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
    outDir: "dist",
    previewPath: previewPathFor(spec.key),
    sourceFiles: [spec.entryFile, "src/main.js", "i18n-works.config.js", ".i18n-works/locales/de.json"],
    ...(spec.staticAssets === undefined
      ? { staticAssets: ["index.html", "styles.css"] }
      : { staticAssets: spec.staticAssets }),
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
    },
    description: "Generated esbuild example running i18n-works with live runtime locale switching.",
    devDependencies: { esbuild: "0.28.2" },
    entryFile: "build.mjs",
    exampleDir: "bundler-esbuild",
    eyebrow: "esbuild live example",
    key: "esbuild",
    pkgScripts: { build: "node build.mjs" },
    pluginPkg: "@i18n-works/bundler-esbuild",
    scriptTag: '<script type="module" src="./main.js"></script>',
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
    },
    description: "Generated Rollup example running i18n-works with live runtime locale switching.",
    devDependencies: { "@rollup/plugin-node-resolve": "^16.1.0", rollup: "^4.71.0" },
    entryFile: "rollup.config.mjs",
    exampleDir: "bundler-rollup",
    eyebrow: "Rollup live example",
    key: "rollup",
    pkgScripts: { build: "rollup -c rollup.config.mjs" },
    pluginPkg: "@i18n-works/bundler-rollup",
    scriptTag: '<script type="module" src="./main.js"></script>',
    title: "i18n-works — Rollup live example",
  });
}

export function generateWebpackExample(version: string): Promise<GeneratedExample> {
  return createBundlerExample(version, {
    buildCommand: "npm run build",
    configFiles: {
      "webpack.config.mjs": `import { fileURLToPath } from "node:url";
import i18nWorks from "@i18n-works/bundler-webpack";

export default {
  entry: "./src/main.js",
  experiments: { typescript: false },
  mode: "production",
  output: {
    clean: true,
    filename: "main.js",
    path: fileURLToPath(new URL("./dist", import.meta.url)),
    publicPath: "auto",
  },
  plugins: [i18nWorks()],
};
`,
    },
    description: "Generated webpack example running i18n-works with live runtime locale switching.",
    devDependencies: { webpack: "5.113.0", "webpack-cli": "7.3.3" },
    entryFile: "webpack.config.mjs",
    exampleDir: "bundler-webpack",
    eyebrow: "webpack live example",
    key: "webpack",
    pkgScripts: { build: "webpack --config webpack.config.mjs" },
    pluginPkg: "@i18n-works/bundler-webpack",
    scriptTag: '<script defer src="./main.js"></script>',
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
    publicPath: "auto",
  },
  plugins: [i18nWorks()],
};
`,
    },
    description: "Generated rspack example running i18n-works with live runtime locale switching.",
    devDependencies: { "@rspack/cli": "2.3.7", "@rspack/core": "2.3.7" },
    entryFile: "rspack.config.mjs",
    exampleDir: "bundler-rspack",
    eyebrow: "rspack live example",
    key: "rspack",
    pkgScripts: { build: "rspack build" },
    pluginPkg: "@i18n-works/bundler-rspack",
    scriptTag: '<script defer src="./main.js"></script>',
    title: "i18n-works — rspack live example",
  });
}

export function generateParcelExample(version: string): Promise<GeneratedExample> {
  return createBundlerExample(version, {
    buildCommand: "npm run build",
    configFiles: {
      ".parcelrc": `${JSON.stringify(
        {
          extends: "@parcel/config-default",
          resolvers: ["./node_modules/@i18n-works/bundler-parcel/dist/resolver.cjs", "..."],
          transformers: {
            "*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}": [
              "./node_modules/@i18n-works/bundler-parcel/dist/transformer.cjs",
              "...",
            ],
          },
        },
        null,
        2,
      )}\n`,
    },
    description: "Generated Parcel 2 example running i18n-works with live runtime locale switching.",
    devDependencies: { parcel: "2.16.4" },
    entryFile: ".parcelrc",
    exampleDir: "bundler-parcel",
    eyebrow: "Parcel 2 live example",
    key: "parcel",
    pkgScripts: { build: "parcel build index.html --public-url ./ --no-cache" },
    pluginPkg: "@i18n-works/bundler-parcel",
    scriptTag: '<script type="module" src="./src/main.js"></script>',
    staticAssets: [],
    title: "i18n-works — Parcel 2 live example",
  });
}

export function generateBunExample(version: string): Promise<GeneratedExample> {
  return createBundlerExample(version, {
    buildCommand: "bun build.ts",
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
    },
    description: "Generated Bun.build example running i18n-works with live runtime locale switching.",
    devDependencies: { "@types/bun": "^1.4.5" },
    entryFile: "build.ts",
    exampleDir: "bundler-bun",
    eyebrow: "Bun.build live example",
    key: "bun",
    pkgScripts: { build: "bun build.ts" },
    pluginPkg: "@i18n-works/bundler-bun",
    scriptTag: '<script type="module" src="./main.js"></script>',
    title: "i18n-works — Bun.build live example",
  });
}
