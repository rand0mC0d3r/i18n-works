import { extname } from "node:path";

import { type ParsedSource, parseScript } from "./ast.js";
import { parseAstro } from "./astro.js";
import { parseSvelte } from "./svelte.js";

/**
 * Parses a source file into the regions that hold JavaScript. Plain modules are one region. Svelte and Astro files are
 * split into their scripts and their markup, so `t()` calls in the markup are found too.
 *
 * @throws SyntaxError if the file, or one of its regions, is not valid.
 */
export function parseSource(code: string, filename: string): ParsedSource {
  switch (extname(filename)) {
    case ".svelte":
      return { regions: parseSvelte(code, filename) };
    case ".astro":
      return { regions: parseAstro(code, filename) };
    default:
      return { regions: [{ root: parseScript(code, filename), offset: 0 }] };
  }
}
