import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { loadPeer, parseScript } from "@i18n-works/compiler";
import type { SourceRegion } from "@i18n-works/compiler";

import type { MemberBindings } from "./bindings.js";

const requireFrom = createRequire(import.meta.url);

/** Minimal shape of `@angular/compiler`'s `parseTemplate` return value. */
export interface AngularTemplateParseResult {
  errors?: null | readonly { msg?: string; toString(): string }[];
  nodes: readonly unknown[];
}

/** Function matching `@angular/compiler`'s `parseTemplate` signature. */
export type AngularTemplateParser = (template: string, templateUrl: string) => AngularTemplateParseResult;

interface AngularSpan {
  end: number;
  start: number;
}

interface AngularAstWithSource {
  ast: unknown;
  source: null | string;
}

interface AngularPropertyRead {
  name: string;
  receiver: { name?: unknown; span?: AngularSpan };
  span: AngularSpan;
}

interface AngularCallNode {
  args: readonly unknown[];
  receiver: AngularPropertyRead;
  sourceSpan?: AngularSpan;
  span: AngularSpan;
}

function loadAngularTemplateParser(filename: string): AngularTemplateParser {
  if (path.isAbsolute(filename) || path.posix.isAbsolute(filename)) {
    if (!existsSync(filename)) {
      throw new Error('AnalogJS files need the "@angular/compiler" package. Install it with your package manager.');
    }
    try {
      const fromFile = createRequire(filename)("@angular/compiler") as { parseTemplate?: AngularTemplateParser };
      if (typeof fromFile.parseTemplate === "function") {
        return fromFile.parseTemplate;
      }
    } catch {
      throw new Error('AnalogJS files need the "@angular/compiler" package. Install it with your package manager.');
    }
  }
  const mod = loadPeer("@angular/compiler", "@angular/compiler", "AnalogJS", requireFrom) as {
    parseTemplate: AngularTemplateParser;
  };
  return mod.parseTemplate;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isAstWithSource(value: unknown): value is AngularAstWithSource {
  return isRecord(value) && "ast" in value && "source" in value && typeof value["source"] === "string";
}

function isSpan(value: unknown): value is AngularSpan {
  return isRecord(value) && typeof value["start"] === "number" && typeof value["end"] === "number";
}

function isComponentReceiver(receiver: AngularPropertyRead["receiver"], source: string): boolean {
  if ("name" in receiver && receiver.name !== undefined) return false;
  if (!isSpan(receiver.span)) return false;
  if (receiver.span.start === receiver.span.end) return true;
  return source.slice(receiver.span.start, receiver.span.end).trim() === "this";
}

function asTranslateCall(value: unknown, source: string, members: MemberBindings): AngularCallNode | undefined {
  if (!isRecord(value) || !Array.isArray(value["args"]) || !isSpan(value["span"])) return undefined;
  const { receiver } = value;
  if (!isRecord(receiver) || typeof receiver["name"] !== "string" || !isSpan(receiver["span"])) return undefined;
  if (!members.localName.has(receiver["name"])) return undefined;
  if (!isRecord(receiver["receiver"]) || !isComponentReceiver(receiver["receiver"], source)) return undefined;
  return value as unknown as AngularCallNode;
}

const SKIP_TEMPLATE_KEYS = new Set(["endSourceSpan", "i18n", "keySpan", "nameSpan", "sourceSpan", "startSourceSpan"]);

function collectAstWithSource(node: unknown, out: AngularAstWithSource[], visited: Set<unknown>): void {
  if (!isRecord(node) || visited.has(node)) return;
  visited.add(node);
  if (Array.isArray(node)) {
    for (const item of node) collectAstWithSource(item, out, visited);
    return;
  }
  if (isAstWithSource(node)) {
    out.push(node);
    return;
  }
  for (const [key, value] of Object.entries(node)) {
    if (SKIP_TEMPLATE_KEYS.has(key) || !isRecord(value)) continue;
    collectAstWithSource(value, out, visited);
  }
}

function collectTemplateCalls(
  node: unknown,
  source: string,
  members: MemberBindings,
  out: { call: AngularCallNode; source: string }[],
  visited: Set<unknown>,
): void {
  if (!isRecord(node) || visited.has(node)) return;
  visited.add(node);
  if (Array.isArray(node)) {
    for (const item of node) collectTemplateCalls(item, source, members, out, visited);
    return;
  }
  const call = asTranslateCall(node, source, members);
  if (call !== undefined) out.push({ call, source });
  for (const [key, value] of Object.entries(node)) {
    if (SKIP_TEMPLATE_KEYS.has(key) || !isRecord(value)) continue;
    collectTemplateCalls(value, source, members, out, visited);
  }
}

function callToRegion(
  call: AngularCallNode,
  source: string,
  templateFilename: string,
  baseOffset: number,
  component: string,
  members: MemberBindings,
): SourceRegion | undefined {
  const localName = members.localName.get(call.receiver.name);
  if (localName === undefined) return undefined;
  const raw = source.slice(call.span.start, call.span.end);
  const calleeLength = call.receiver.span.end - call.span.start;
  const rewritten = `${localName}${raw.slice(calleeLength)}`;
  const absStart = isSpan(call.sourceSpan) ? call.sourceSpan.start : call.span.start;
  return {
    component,
    offset: baseOffset + absStart - 1,
    root: parseScript(`[${rewritten}\n]`, templateFilename),
  };
}

/**
 * Extracts JS expression regions for every component-bound translation call in an Angular template.
 *
 * @throws SyntaxError if Angular's template parser reports an error or a call expression is not valid syntax.
 */
export function extractTemplateRegions(
  template: string,
  templateFilename: string,
  baseOffset: number,
  component: string,
  members: MemberBindings,
  parseTemplateFn?: AngularTemplateParser,
): SourceRegion[] {
  const parseTemplate = parseTemplateFn ?? loadAngularTemplateParser(templateFilename);
  const parsed = parseTemplate(template, templateFilename);
  if (parsed.errors && parsed.errors.length > 0) {
    const [first] = parsed.errors;
    const message = typeof first.msg === "string" ? first.msg : String(first);
    throw new SyntaxError(`${templateFilename}: ${message}`);
  }

  const expressions: AngularAstWithSource[] = [];
  collectAstWithSource(parsed.nodes, expressions, new Set<unknown>());

  const calls: { call: AngularCallNode; source: string }[] = [];
  for (const expression of expressions) {
    if (expression.source === null) continue;
    collectTemplateCalls(expression.ast, expression.source, members, calls, new Set<unknown>());
  }

  const regions: SourceRegion[] = [];
  for (const { call, source } of calls) {
    const region = callToRegion(call, source, templateFilename, baseOffset, component, members);
    if (region !== undefined) regions.push(region);
  }
  return regions;
}
