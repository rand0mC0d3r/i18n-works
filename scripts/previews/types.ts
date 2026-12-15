export const EXAMPLE_KEYS = [
  "analog",
  "astro",
  "bun",
  "esbuild",
  "next",
  "parcel",
  "preact",
  "react",
  "react-router",
  "rollup",
  "rspack",
  "solid",
  "svelte",
  "tanstack-start",
  "turbopack",
  "typescript",
  "vite",
  "vue",
  "web-components",
  "webpack",
] as const;

export type ExampleKey = (typeof EXAMPLE_KEYS)[number];

export interface GeneratedExample {
  buildCommand: string;
  description: string;
  entryFile: string;
  exampleDir: string;
  files: Record<string, string>;
  key: ExampleKey;
  locales: readonly string[];
  outDir: string;
  previewPath: string;
  sourceFiles: readonly string[];
  staticAssets?: readonly string[];
  title: string;
  version: string;
}

export interface PreviewManifestEntry {
  description: string;
  entryFile: string;
  files: Record<string, string>;
  generatedAt: string;
  i18nWorksVersion: string;
  locales: string[];
  previewPath: string;
  title: string;
}

export type PreviewManifest = Record<ExampleKey, PreviewManifestEntry>;
