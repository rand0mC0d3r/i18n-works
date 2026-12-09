import { createRequire } from "node:module";
import { basename, extname } from "node:path";

import { loadPeer } from "@i18n-works/compiler";
import type { Node, SourceAdapter, SourceRegion } from "@i18n-works/compiler";
import type * as SvelteCompiler from "svelte/compiler";

const requireFrom = createRequire(import.meta.url);

let compiler: typeof SvelteCompiler | undefined;

/** Parses a component with Svelte's modern AST, whose positions are already offsets into the file. */
function parseSvelteRoot(code: string, filename: string): SvelteCompiler.AST.Root {
  compiler ??= loadPeer("svelte/compiler", "svelte", "Svelte", requireFrom) as typeof SvelteCompiler;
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
function parseSvelte(code: string, filename: string): SourceRegion[] {
  const root = parseSvelteRoot(code, filename);
  const component = basename(filename, extname(filename));
  const regions: SourceRegion[] = [];
  if (root.module) regions.push({ offset: 0, root: root.module.content as Node });
  if (root.instance) regions.push({ component, offset: 0, root: root.instance.content as Node });
  // Markup nodes are not ESTree nodes, but the walk only reads their `type` and children.
  regions.push({ component, offset: 0, root: root.fragment as unknown as Node });
  return regions;
}

/** Where `import` statements go: just after the `<script>` tag of the instance script, or the module script. */
export function svelteImportOffset(code: string, filename: string): number {
  const root = parseSvelteRoot(code, filename);
  const script = root.instance ?? root.module;
  return script ? (script.content as Node).start : 0;
}

/** Handles `.svelte` components: their scripts and markup are both searched, and imports go inside the script. */
export const svelteAdapter: SourceAdapter = {
  extensions: [".svelte"],
  importSlot: (code, filename) => ({
    format: (imports) => `\n${imports}`,
    offset: svelteImportOffset(code, filename),
  }),
  parse: parseSvelte,
};
