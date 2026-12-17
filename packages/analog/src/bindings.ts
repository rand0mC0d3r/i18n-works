import { basename, extname } from "node:path";

import { isStringLiteral, RUNTIME_MODULE, walk } from "@i18n-works/compiler";
import type { Node } from "@i18n-works/compiler";

/** Local names bound to `t`, `tt` and `tauto` by imports from `virtual:i18n-works`. */
export interface TranslateBindings {
  t: Set<string>;
  tauto: Set<string>;
  tt: Set<string>;
}

/** Component property names assigned from imported translation helpers, e.g. `protected readonly t = t`. */
export interface MemberBindings extends TranslateBindings {
  /** Maps each exposed class property name to the imported local identifier it aliases. */
  localName: Map<string, string>;
}

/** Inline or external template discovered on an Angular `@Component` class. */
export interface ComponentTemplate {
  className: string;
  inlineTemplate?: { content: string; offset: number };
  members: MemberBindings;
  templateUrl?: string;
}

const ANGULAR_CORE_MODULE = "@angular/core";

/** Creates an empty {@link MemberBindings} record. */
function emptyMemberBindings(): MemberBindings {
  return {
    localName: new Map<string, string>(),
    t: new Set<string>(),
    tauto: new Set<string>(),
    tt: new Set<string>(),
  };
}

/** True when at least one `t`, `tt` or `tauto` binding is present. */
export function hasTranslateBindings(bindings: TranslateBindings): boolean {
  return bindings.t.size > 0 || bindings.tt.size > 0 || bindings.tauto.size > 0;
}

/** Extracts local names imported for `t`, `tt` and `tauto` from `virtual:i18n-works`. */
export function readTranslateImports(root: Node): TranslateBindings {
  const names: TranslateBindings = { t: new Set<string>(), tauto: new Set<string>(), tt: new Set<string>() };
  if (root.type !== "Program") return names;
  for (const statement of root.body) {
    if (statement.type !== "ImportDeclaration" || statement.source.value !== RUNTIME_MODULE) continue;
    for (const specifier of statement.specifiers) {
      if (specifier.type !== "ImportSpecifier") continue;
      const imported = specifier.imported.type === "Identifier" ? specifier.imported.name : specifier.imported.value;
      if (imported === "t") names.t.add(specifier.local.name);
      if (imported === "tt") names.tt.add(specifier.local.name);
      if (imported === "tauto") names.tauto.add(specifier.local.name);
    }
  }
  return names;
}

function componentDecoratorNames(root: Node): Set<string> {
  const names = new Set<string>(["Component"]);
  if (root.type !== "Program") return names;
  for (const statement of root.body) {
    if (statement.type !== "ImportDeclaration" || statement.source.value !== ANGULAR_CORE_MODULE) continue;
    for (const specifier of statement.specifiers) {
      if (specifier.type !== "ImportSpecifier") continue;
      const imported = specifier.imported.type === "Identifier" ? specifier.imported.name : specifier.imported.value;
      if (imported === "Component") names.add(specifier.local.name);
    }
  }
  return names;
}

function recordMemberBinding(
  members: MemberBindings,
  property: string,
  sourceName: string,
  imports: TranslateBindings,
): void {
  if (imports.t.has(sourceName)) {
    members.t.add(property);
    members.localName.set(property, sourceName);
  } else if (imports.tt.has(sourceName)) {
    members.tt.add(property);
    members.localName.set(property, sourceName);
  } else if (imports.tauto.has(sourceName)) {
    members.tauto.add(property);
    members.localName.set(property, sourceName);
  }
}

function collectConstructorBindings(node: Node, imports: TranslateBindings, members: MemberBindings): void {
  walk(node, (child) => {
    if (child.type !== "AssignmentExpression" || child.operator !== "=") return;
    if (child.left.type !== "MemberExpression" || child.left.computed) return;
    if (child.left.object.type !== "ThisExpression" || child.left.property.type !== "Identifier") return;
    if (child.right.type !== "Identifier") return;
    recordMemberBinding(members, child.left.property.name, child.right.name, imports);
  });
}

/** Finds class properties initialized from imported translation helpers on one class declaration. */
function readClassMemberBindings(classNode: Node, imports: TranslateBindings): MemberBindings {
  const members = emptyMemberBindings();
  if (classNode.type !== "ClassDeclaration" && classNode.type !== "ClassExpression") return members;
  for (const element of classNode.body.body) {
    if (
      element.type === "PropertyDefinition" &&
      !element.computed &&
      element.key.type === "Identifier" &&
      element.value?.type === "Identifier"
    ) {
      recordMemberBinding(members, element.key.name, element.value.name, imports);
    } else if (element.type === "MethodDefinition" && element.kind === "constructor") {
      collectConstructorBindings(element.value, imports, members);
    }
  }
  return members;
}

/** Merges class property bindings for translation helpers across every class in a module. */
export function readFileMemberBindings(root: Node, imports: TranslateBindings): MemberBindings {
  const merged = emptyMemberBindings();
  walk(root, (node) => {
    if (node.type !== "ClassDeclaration" && node.type !== "ClassExpression") return;
    const found = readClassMemberBindings(node, imports);
    for (const name of found.t) merged.t.add(name);
    for (const name of found.tt) merged.tt.add(name);
    for (const name of found.tauto) merged.tauto.add(name);
    for (const [key, value] of found.localName) merged.localName.set(key, value);
  });
  return merged;
}

function staticStringValue(node: Node): undefined | { content: string; offset: number } {
  if (isStringLiteral(node)) return { content: node.value, offset: node.start + 1 };
  if (node.type === "TemplateLiteral" && node.expressions.length === 0) {
    const quasi = node.quasis.at(0);
    if (quasi === undefined) return undefined;
    return { content: quasi.value.cooked ?? quasi.value.raw, offset: quasi.start + 1 };
  }
  return undefined;
}

function isComponentDecorator(decorator: Node, decoratorNames: Set<string>): boolean {
  if (decorator.type !== "Decorator" || decorator.expression.type !== "CallExpression") return false;
  const { callee } = decorator.expression;
  if (callee.type === "Identifier") return decoratorNames.has(callee.name);
  if (callee.type === "MemberExpression" && !callee.computed && callee.property.type === "Identifier") {
    return callee.property.name === "Component";
  }
  return false;
}

function readComponentTemplateMeta(
  decorator: Node,
  decoratorNames: Set<string>,
): undefined | { inlineTemplate?: { content: string; offset: number }; templateUrl?: string } {
  if (!isComponentDecorator(decorator, decoratorNames)) return undefined;
  const { expression } = decorator as Extract<Node, { type: "Decorator" }>;
  const firstArg = expression.type === "CallExpression" ? expression.arguments.at(0) : undefined;
  if (firstArg?.type !== "ObjectExpression") return undefined;

  let inlineTemplate: undefined | { content: string; offset: number };
  let templateUrl: string | undefined;
  for (const property of firstArg.properties) {
    if (property.type !== "Property" || property.computed || property.key.type !== "Identifier") continue;
    const text = staticStringValue(property.value);
    if (text === undefined) continue;
    if (property.key.name === "template") inlineTemplate = text;
    if (property.key.name === "templateUrl") templateUrl = text.content;
  }
  if (inlineTemplate === undefined && templateUrl === undefined) return undefined;
  return {
    ...(inlineTemplate === undefined ? {} : { inlineTemplate }),
    ...(templateUrl === undefined ? {} : { templateUrl }),
  };
}

/**
 * Discovers Angular `@Component` decorators whose classes expose at least one imported translation helper.
 *
 * Classes that do not bind a translation helper on the instance cannot call `t()` in their templates and are skipped.
 */
export function findComponentTemplates(root: Node, filename: string, imports: TranslateBindings): ComponentTemplate[] {
  const decoratorNames = componentDecoratorNames(root);
  const fallbackName = basename(filename, extname(filename));
  const templates: ComponentTemplate[] = [];

  walk(root, (node) => {
    if (node.type !== "ClassDeclaration" && node.type !== "ClassExpression") return;
    const members = readClassMemberBindings(node, imports);
    if (!hasTranslateBindings(members)) return;
    const className = node.id?.name ?? fallbackName;
    for (const decorator of node.decorators) {
      const meta = readComponentTemplateMeta(decorator, decoratorNames);
      if (meta === undefined) continue;
      templates.push({
        className,
        ...(meta.inlineTemplate === undefined ? {} : { inlineTemplate: meta.inlineTemplate }),
        members,
        ...(meta.templateUrl === undefined ? {} : { templateUrl: meta.templateUrl }),
      });
    }
  });

  return templates;
}
