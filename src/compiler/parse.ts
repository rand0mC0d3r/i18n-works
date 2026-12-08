import { findAdapter } from "./adapter.js";
import type { SourceAdapter } from "./adapter.js";
import { parseScript } from "./ast.js";
import type { ParsedSource } from "./ast.js";

/**
 * Parses a source file into the regions that hold JavaScript. Plain modules are one region. A file that an adapter
 * handles, such as a Svelte or Astro component, is split by that adapter into its scripts and its markup, so `t()`
 * calls in the markup are found too.
 *
 * @throws SyntaxError if the file, or one of its regions, is not valid.
 */
export function parseSource(code: string, filename: string, adapters: readonly SourceAdapter[] = []): ParsedSource {
  const adapter = findAdapter(adapters, filename);
  if (adapter) return { regions: adapter.parse(code, filename) };
  return { regions: [{ offset: 0, root: parseScript(code, filename) }] };
}
