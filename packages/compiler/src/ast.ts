import { parseSync } from "oxc-parser";
import type { Node as OxcNode, StringLiteral as OxcStringLiteral } from "oxc-parser";

export type Node = OxcNode;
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
export type StringLiteral = OxcStringLiteral;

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

const isFunction = (node: Node, parent: Node | undefined): boolean => {
  if (node.type === "FunctionExpression") {
    // Methods are not function expressions in Babel, so they are skipped here to keep component names identical.
    const isMethod =
      parent?.type === "MethodDefinition" || (parent?.type === "Property" && (parent.method || parent.kind !== "init"));
    return !isMethod;
  }
  return node.type === "FunctionDeclaration" || node.type === "ArrowFunctionExpression";
};

/**
 * `ancestors` runs from the root to the parent of the node being inspected, so the enclosing function's parent is one
 * step back. `fallback` names calls outside any function.
 */
export function componentName(ancestors: Node[], fallback: string): string {
  let index = ancestors.length - 1;
  while (index >= 0 && !isFunction(ancestors[index], ancestors[index - 1])) index--;
  if (index < 0) return fallback;
  const fn = ancestors[index];
  const parent = index > 0 ? ancestors[index - 1] : undefined;
  if (parent?.type === "VariableDeclarator" && parent.id.type === "Identifier") return parent.id.name;
  if (fn.type === "FunctionDeclaration" && fn.id) return fn.id.name;
  return "<anonymous>";
}
