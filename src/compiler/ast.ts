import { type ESTree, parseSync } from "rolldown/utils";

export type Node = ESTree.Node;
/** A parsed file, ready for AST traversal. */
export interface ParsedSource {
  regions: SourceRegion[];
}

/**
 * A piece of a file that holds JavaScript, parsed on its own. Svelte and Astro files have several: the scripts and the
 * markup, which contains expressions.
 */
export interface SourceRegion {
  /** Name reported for calls outside any function. Defaults to the module scope. */
  component?: string;
  /** Added to every position in `root` to get the position in the file. */
  offset: number;
  root: Node;
}
export type StringLiteral = ESTree.StringLiteral;

/** Callback invoked by {@link walk} for every node, with its ancestors. Returning `false` skips the node's children. */
export type Visitor = (node: Node, ancestors: Ancestors) => boolean | void;

/** Nodes from the root down to a node's parent, in order. */
type Ancestors = Node[];

/** Distinguishes AST nodes from other object values by the presence of a string `type`. */
function isNode(value: unknown): value is Node {
  return typeof value === "object" && value !== null && typeof (value as { type?: unknown }).type === "string";
}

/** Other literal kinds (numbers, regexes, ...) share the `Literal` type, so the value is checked as well. */
export function isStringLiteral(node: unknown): node is StringLiteral {
  return isNode(node) && node.type === "Literal" && typeof (node as { value?: unknown }).value === "string";
}

/**
 * Parses TSX source with oxc. Both module and script syntax are accepted.
 *
 * @throws SyntaxError with the file name and the first parser error.
 */
export function parseScript(code: string, filename: string): Node {
  const result = parseSync(filename, code, { lang: "tsx", sourceType: "unambiguous" });
  if (result.errors.length > 0) throw new SyntaxError(`${filename}: ${result.errors[0].message}`);
  return result.program;
}

/** Pre-order traversal that also hands the visitor the chain of ancestors, from the root down to the parent. */
export function walk(root: Node, visit: Visitor): void {
  const ancestors: Ancestors = [];
  const visitNode = (node: Node): void => {
    if (visit(node, ancestors) === false) return;
    ancestors.push(node);
    for (const key of Object.keys(node)) {
      if (key === "parent") continue;
      const value: unknown = (node as unknown as Record<string, unknown>)[key];
      if (Array.isArray(value)) {
        for (const child of value) if (isNode(child)) visitNode(child);
      } else if (isNode(value)) visitNode(value);
    }
    ancestors.pop();
  };
  visitNode(root);
}
