import { writeFile } from "node:fs/promises";
import path from "node:path";

import { defineConfig } from "tsdown";

const CLIENT_DTS = `declare module "virtual:i18n-works" {
  export const locales: readonly string[];
  export function getLocale(): string;
  export function getVersion(): number;
  export function resolveSupported(preferred?: readonly string[]): string;
  export function setLocale(locale: string): Promise<void>;
  export function subscribe(listener: (locale: string) => void): () => void;
  export function t(source: string, values?: Record<string, unknown>): string;
  export function tauto(source: string, hint: string): string;
  export function tauto(source: string, values?: Record<string, unknown>, hint?: string): string;
  export function tt(source: string, values?: Record<string, unknown>, hint?: string): string;
}
`;

export default defineConfig({
  clean: true,
  deps: { neverBundle: ["bun"] },
  dts: true,
  entry: [
    "index.ts",
    "runtime.ts",
    "cli.ts",
    "cli/bin.ts",
    "vite.ts",
    "esbuild.ts",
    "rollup.ts",
    "webpack.ts",
    "rspack.ts",
    "bun.ts",
  ],
  failOnWarn: true,
  fixedExtension: false,
  format: "esm",
  minify: true,
  async onSuccess(): Promise<void> {
    await writeFile(path.join(import.meta.dirname, "dist/client.d.ts"), CLIENT_DTS, "utf8");
  },
  suppressWarnings: [/TypeScript Go is experimental/u],
  target: "node22.18",
  treeshake: true,
  unbundle: false,
});
