import { basename, extname } from "node:path";

import type * as SvelteCompiler from "svelte/compiler";

import type { Node, SourceRegion } from "./ast.js";
import { loadPeer } from "./peer.js";

let compiler: typeof SvelteCompiler | undefined;

/** Parses a component with Svelte's modern AST, whose positions are already offsets into the file. */
export function parseSvelteRoot(code: string, filename: string): SvelteCompiler.AST.Root {
  compiler ??= loadPeer("svelte/compiler", "svelte", "Svelte") as typeof SvelteCompiler;
  try {
    return compiler.parse(code, { modern: true });
  } catch (error) {
    throw new SyntaxError(`${filename}: ${(error as Error).message}`, { cause: error });
  }
}

/**
 * Splits a component into its `<script>` blocks and its markup. The root's other keys, such as `js`, repeat the script
 * programs, so only these three are walked. Component-level code is named after the file, and module-level code is
 * not.
 */
export function parseSvelte(code: string, filename: string): SourceRegion[] {
  const root = parseSvelteRoot(code, filename);
  const component = basename(filename, extname(filename));
  const regions: SourceRegion[] = [];
  if (root.module) regions.push({ root: root.module.content as Node, offset: 0 });
  if (root.instance) regions.push({ root: root.instance.content as Node, offset: 0, component });
  // Markup nodes are not ESTree nodes, but the walk only reads their `type` and children.
  regions.push({ root: root.fragment as unknown as Node, offset: 0, component });
  return regions;
}

/** Where `import` statements go: just after the `<script>` tag of the instance script, or the module script. */
export function svelteImportOffset(code: string, filename: string): number {
  const root = parseSvelteRoot(code, filename);
  const script = root.instance ?? root.module;
  return script ? (script.content as Node).start : 0;
}
