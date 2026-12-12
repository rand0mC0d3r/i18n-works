import { componentName, isStringLiteral, parseScript, walk } from "../src/ast.js";
import type { Node } from "../src/ast.js";

function visitedTypesSkipping(ast: Node, skippedType: string): string[] {
  const visited: string[] = [];
  walk(ast, (node) => {
    visited.push(node.type);
    if (node.type === skippedType) return false;
    return undefined;
  });
  return visited;
}

function collectLiteralValues(ast: Node): unknown[] {
  const literals: unknown[] = [];
  walk(ast, (node) => {
    if (node.type === "Literal") literals.push((node as { value?: unknown }).value);
  });
  return literals;
}

function collectStringLiterals(ast: Node): string[] {
  const matches: string[] = [];
  walk(ast, (node) => {
    if (isStringLiteral(node)) matches.push(node.value);
  });
  return matches;
}

function firstNodeOfType(ast: Node, type: string): Node {
  let found: Node | undefined;
  walk(ast, (node) => {
    if (node.type === type) {
      found = node;
      return false;
    }
    return undefined;
  });
  if (found === undefined) throw new Error(`No ${type} node found`);
  return found;
}

describe("walk", () => {
  it("skips a node's children when the visitor returns false", () => {
    const ast = parseScript("function a() { const x = 1; } const y = 2;", "sample.ts");
    const visited = visitedTypesSkipping(ast, "FunctionDeclaration");

    expect(visited).toContain("FunctionDeclaration");
    expect(visited).not.toContain("BlockStatement");
    expect(visited).toContain("VariableDeclaration");
  });

  it("ignores parent back-references and non-node array elements while traversing", () => {
    const ast = parseScript("const sparse = [1, , 2];", "sparse.ts") as Node & { parent?: Node };
    ast.parent = ast;

    expect(collectLiteralValues(ast)).toStrictEqual([1, 2]);
  });
});

describe("isStringLiteral", () => {
  it("distinguishes string literals from other literals and non-nodes", () => {
    const ast = parseScript('const values = ["text", 42, true];', "literals.ts");

    expect(collectStringLiterals(ast)).toStrictEqual(["text"]);
    expect(isStringLiteral(null)).toBeFalsy();
    expect(isStringLiteral({ type: "Literal", value: 42 })).toBeFalsy();
  });
});

describe("componentName", () => {
  it("returns <anonymous> for a root-level anonymous function with no parent ancestor", () => {
    const fn = firstNodeOfType(parseScript("(function () {})", "anon.ts"), "FunctionExpression");
    expect(componentName([fn], "<module>")).toBe("<anonymous>");
  });
});
