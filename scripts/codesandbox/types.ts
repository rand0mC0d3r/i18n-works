export const EXAMPLE_KEYS = [
  "analog",
  "astro",
  "bun",
  "esbuild",
  "next",
  "preact",
  "react",
  "react-router",
  "rollup",
  "rspack",
  "solid",
  "svelte",
  "tanstack-start",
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
  devCommand: string;
  entryFile: string;
  files: Record<string, string>;
  key: ExampleKey;
  locales: readonly string[];
  port: number;
  setupCommand: string;
  tags: readonly string[];
  title: string;
  version: string;
}

export interface SandboxManifestEntry {
  description: string;
  editorUrl: string;
  embedUrl: string;
  entryFile: string;
  generatedAt: string;
  i18nWorksVersion: string;
  locales: string[];
  port: number;
  previewUrl: string;
  sandboxId: string;
  title: string;
}

export type SandboxManifest = Record<ExampleKey, SandboxManifestEntry>;
