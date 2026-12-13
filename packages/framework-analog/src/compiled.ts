import { componentName, isStringLiteral, MODULE_SCOPE, parseScript, RUNTIME_MODULE, walk } from "@i18n-works/compiler";
import type { Node, StringLiteral } from "@i18n-works/compiler";
import { argumentNames, createFingerprint, normalizeSource } from "@i18n-works/core";
import type { ExtractedMessage, ResolvedMessage } from "@i18n-works/core";

import { hasTranslateBindings, readFileMemberBindings, readTranslateImports } from "./bindings.js";
import type { MemberBindings, TranslateBindings } from "./bindings.js";

const hasLetter = (text: string): boolean => /[A-Za-z]/u.test(text);

type CallKind = "t" | "tauto" | "tt";

interface CompiledCall {
  argument: StringLiteral;
  autoPlural: boolean;
  hintArgument: Node | undefined;
  values: Node | undefined;
}

function callKindFor(callee: Node, imports: TranslateBindings, members: MemberBindings): CallKind | undefined {
  if (callee.type === "Identifier") {
    if (imports.tt.has(callee.name)) return "tt";
    if (imports.tauto.has(callee.name)) return "tauto";
    if (imports.t.has(callee.name)) return "t";
    return undefined;
  }
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    (callee.object.type === "Identifier" || callee.object.type === "ThisExpression") &&
    callee.property.type === "Identifier"
  ) {
    if (members.tt.has(callee.property.name)) return "tt";
    if (members.tauto.has(callee.property.name)) return "tauto";
    if (members.t.has(callee.property.name)) return "t";
  }
  return undefined;
}

function compiledCallOf(node: Node, imports: TranslateBindings, members: MemberBindings): CompiledCall | undefined {
  if (node.type !== "CallExpression") return undefined;
  const kind = callKindFor(node.callee, imports, members);
  if (kind === undefined) return undefined;
  const autoPlural = kind === "tt";
  const hinted = autoPlural || kind === "tauto";
  const hintOnly = kind === "tauto" && isStringLiteral(node.arguments.at(1));
  if (node.arguments.length > (hinted && !hintOnly ? 3 : 2)) return undefined;
  const [argument] = node.arguments;
  const values = hintOnly ? undefined : node.arguments.at(1);
  const hintArgument = hinted ? node.arguments.at(hintOnly ? 1 : 2) : undefined;
  if (!isStringLiteral(argument) || values?.type === "SpreadElement") return undefined;
  if (hintArgument !== undefined && !isStringLiteral(hintArgument)) return undefined;
  return { argument, autoPlural, hintArgument, values };
}

function checkIcu(source: string, filename: string): void {
  try {
    argumentNames(source);
  } catch (error) {
    throw new SyntaxError(`${filename}: t() message is not valid ICU MessageFormat: ${(error as Error).message}`, {
      cause: error,
    });
  }
}

/**
 * Extracts direct `t()`/`tt()`/`tauto()` calls and compiled Angular template member calls (such as `ctx.t(...)`,
 * `ctx_r0.tt(...)` or `this.t(...)`) from JavaScript emitted by `@analogjs/vite-plugin-angular`.
 */
export function extractCompiledMessages(code: string, filename: string): ExtractedMessage[] {
  if (!code.includes(RUNTIME_MODULE)) return [];
  const root = parseScript(code, filename);
  const imports = readTranslateImports(root);
  if (!hasTranslateBindings(imports)) return [];
  const members = readFileMemberBindings(root, imports);

  const found: ExtractedMessage[] = [];
  walk(root, (node, ancestors) => {
    const call = compiledCallOf(node, imports, members);
    if (call === undefined) return;
    const { argument, autoPlural, hintArgument, values } = call;
    const source = normalizeSource(argument.value);
    if (!source || !hasLetter(source)) return;
    if (values !== undefined) checkIcu(source, filename);
    const hint = isStringLiteral(hintArgument) ? normalizeSource(hintArgument.value) : undefined;
    found.push({
      autoPlural: autoPlural || undefined,
      component: componentName(ancestors, MODULE_SCOPE),
      end: node.end,
      file: filename,
      fingerprint: createFingerprint({ autoPlural, hint, source }),
      hint: hint !== undefined && hint.length > 0 ? hint : undefined,
      source,
      start: node.start,
      valuesStart: values?.start,
    });
  });

  return found.toSorted((a, b) => a.start - b.start);
}

interface IndexedPool {
  byComponent: Map<string, ResolvedMessage[]>;
  fallback: ResolvedMessage[];
  lastId: string | undefined;
}

function buildIndexedPools(indexed: readonly ResolvedMessage[]): Map<string, IndexedPool> {
  const pools = new Map<string, IndexedPool>();
  for (const message of indexed) {
    let pool = pools.get(message.fingerprint);
    if (pool === undefined) {
      pool = { byComponent: new Map<string, ResolvedMessage[]>(), fallback: [], lastId: undefined };
      pools.set(message.fingerprint, pool);
    }
    const list = pool.byComponent.get(message.component) ?? [];
    list.push(message);
    pool.byComponent.set(message.component, list);
    pool.fallback.push(message);
  }
  return pools;
}

function takeResolvedId(pool: IndexedPool, component: string, taken: Set<ResolvedMessage>): string | undefined {
  const componentList = pool.byComponent.get(component);
  const exact = componentList?.find((candidate) => !taken.has(candidate));
  if (exact !== undefined) {
    taken.add(exact);
    pool.lastId = exact.id;
    return exact.id;
  }
  const next = pool.fallback.find((candidate) => !taken.has(candidate));
  if (next !== undefined) {
    taken.add(next);
    pool.lastId = next.id;
    return next.id;
  }
  return pool.lastId;
}

/**
 * Pairs calls extracted from Angular's compiled JavaScript with the registry IDs resolved during source indexing.
 *
 * Keeps the compiled offsets so `transformSource` can rewrite the emitted JavaScript directly.
 */
export function remapResolvedMessages(
  compiled: readonly ExtractedMessage[],
  indexed: readonly ResolvedMessage[],
): ResolvedMessage[] {
  const pools = buildIndexedPools(indexed);
  const taken = new Set<ResolvedMessage>();
  const resolved: ResolvedMessage[] = [];

  for (const message of compiled) {
    const pool = pools.get(message.fingerprint);
    if (pool === undefined) continue;
    const id = takeResolvedId(pool, message.component, taken);
    if (id === undefined) continue;
    resolved.push({ ...message, id });
  }
  return resolved;
}
