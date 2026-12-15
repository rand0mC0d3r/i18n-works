import { generateAnalogExample } from "./examples-analog";
import { generateAstroExample } from "./examples-astro";
import {
  generateBunExample,
  generateEsbuildExample,
  generateParcelExample,
  generateRollupExample,
  generateRspackExample,
  generateWebpackExample,
} from "./examples-bundlers";
import { generatePreactExample, generateReactExample } from "./examples-jsx";
import { generateNextExample } from "./examples-next";
import { generateTypeScriptExample, generateViteExample, generateWebComponentsExample } from "./examples-plain";
import { generateReactRouterExample, generateTanstackStartExample } from "./examples-react-meta";
import { generateSvelteExample, generateVueExample } from "./examples-sfc";
import { generateSolidExample } from "./examples-solid";
import { generateTurbopackExample } from "./examples-turbopack";
import { EXAMPLE_KEYS } from "./types";
import type { ExampleKey, GeneratedExample } from "./types";

type ExampleGenerator = (version: string) => GeneratedExample | Promise<GeneratedExample>;

const GENERATORS: Record<ExampleKey, ExampleGenerator> = {
  analog: generateAnalogExample,
  astro: generateAstroExample,
  bun: generateBunExample,
  esbuild: generateEsbuildExample,
  next: generateNextExample,
  parcel: generateParcelExample,
  preact: generatePreactExample,
  react: generateReactExample,
  "react-router": generateReactRouterExample,
  rollup: generateRollupExample,
  rspack: generateRspackExample,
  solid: generateSolidExample,
  svelte: generateSvelteExample,
  "tanstack-start": generateTanstackStartExample,
  turbopack: generateTurbopackExample,
  typescript: generateTypeScriptExample,
  vite: generateViteExample,
  vue: generateVueExample,
  "web-components": generateWebComponentsExample,
  webpack: generateWebpackExample,
};

export function isExampleKey(value: string): value is ExampleKey {
  return (EXAMPLE_KEYS as readonly string[]).includes(value);
}

/** Generates the self-contained static preview project for any documented framework or bundler guide. */
export async function generateExample(key: ExampleKey, version: string): Promise<GeneratedExample> {
  return GENERATORS[key](version);
}
