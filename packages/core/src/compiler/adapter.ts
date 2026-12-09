import { extname } from "node:path";

import type { SourceRegion } from "./ast.js";

/** Where and how the imports the transform injects go into a file, such as inside a component's script. */
export interface ImportSlot {
  /** Wraps the joined import statements so they fit at `offset`. */
  format: (imports: string) => string;
  /** Index in the file where the imports are inserted. */
  offset: number;
}

/**
 * Parses one family of source files, such as Svelte components, into the regions that hold JavaScript. Plain JavaScript
 * and TypeScript modules need no adapter; the compiler handles them itself.
 */
export interface SourceAdapter {
  /** File extensions this adapter handles, with the leading dot, such as `.svelte`. */
  readonly extensions: readonly string[];
  /**
   * Rewrites a JavaScript expression that replaces the source at `offset`, so it stays valid where it lands. Omit it
   * when the syntax around a call accepts JavaScript as written, as in `{t("Save")}`.
   */
  fitExpression?(code: string, filename: string, offset: number, expression: string): string;
  /** Returns where injected imports go in the file. */
  importSlot(code: string, filename: string): ImportSlot;
  /**
   * Splits a file into its JavaScript regions.
   *
   * @throws SyntaxError if the file is not valid.
   */
  parse(code: string, filename: string): SourceRegion[];
}

/** Returns the adapter that handles `filename`'s extension, or `undefined` for plain JavaScript and TypeScript. */
export function findAdapter(adapters: readonly SourceAdapter[], filename: string): SourceAdapter | undefined {
  const extension = extname(filename);
  return adapters.find((adapter) => adapter.extensions.includes(extension));
}
