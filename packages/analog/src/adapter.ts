import { readFileSync } from "node:fs";
import path from "node:path";

import { parseScript, RUNTIME_MODULE } from "@i18n-works/compiler";
import type { ImportSlot, SourceAdapter, SourceRegion } from "@i18n-works/compiler";

import { findComponentTemplates, hasTranslateBindings, readTranslateImports } from "./bindings.js";
import { extractTemplateRegions } from "./template.js";
import type { AngularTemplateParser } from "./template.js";

/** Matches one leading string-literal directive such as `"use strict";`, including its line break. */
const DIRECTIVE = /\s*(["'])[^"'\n]*\1[ \t]*;?[ \t]*(?:\r?\n|$)/uy;

function moduleImportOffset(code: string): number {
  let offset = 0;
  if (code.startsWith("#!")) {
    const eol = code.indexOf("\n");
    offset = eol === -1 ? code.length : eol + 1;
  }
  DIRECTIVE.lastIndex = offset;
  for (let match = DIRECTIVE.exec(code); match; match = DIRECTIVE.exec(code)) offset = DIRECTIVE.lastIndex;
  return offset;
}

/**
 * Splits an AnalogJS / Angular TypeScript file into its TypeScript region plus regions for any inline `template` or
 * external `templateUrl` templates on `@Component` classes that expose imported translation helpers.
 */
export function parseAnalog(code: string, filename: string, parseTemplateFn?: AngularTemplateParser): SourceRegion[] {
  const root = parseScript(code, filename);
  const regions: SourceRegion[] = [{ offset: 0, root }];
  if (!code.includes(RUNTIME_MODULE)) return regions;
  const imports = readTranslateImports(root);
  if (!hasTranslateBindings(imports)) return regions;

  for (const component of findComponentTemplates(root, filename, imports)) {
    if (component.inlineTemplate !== undefined) {
      regions.push(
        ...extractTemplateRegions(
          component.inlineTemplate.content,
          filename,
          component.inlineTemplate.offset,
          component.className,
          component.members,
          parseTemplateFn,
        ),
      );
    }
    if (component.templateUrl !== undefined) {
      const templatePath = path.resolve(path.dirname(filename), component.templateUrl);
      const templateCode = readFileSync(templatePath, "utf8");
      regions.push(
        ...extractTemplateRegions(
          templateCode,
          templatePath,
          0,
          component.className,
          component.members,
          parseTemplateFn,
        ),
      );
    }
  }
  return regions;
}

/** Resolves all external `templateUrl` paths referenced by `@Component` classes in `code`. */
export function findExternalTemplates(code: string, filename: string): string[] {
  if (!code.includes(RUNTIME_MODULE)) return [];
  const root = parseScript(code, filename);
  const imports = readTranslateImports(root);
  if (!hasTranslateBindings(imports)) return [];
  const dir = path.dirname(filename);
  const paths: string[] = [];
  for (const component of findComponentTemplates(root, filename, imports)) {
    if (component.templateUrl !== undefined) paths.push(path.resolve(dir, component.templateUrl));
  }
  return paths;
}

/**
 * Source adapter for AnalogJS and Angular TypeScript files. Extracts `t()`, `tt()` and `tauto()` calls from TypeScript
 * code as well as inline `template` and external `templateUrl` templates on `@Component` classes.
 */
export const analogAdapter: SourceAdapter = {
  extensions: [".ts", ".mts", ".cts"],
  importSlot: (code): ImportSlot => ({
    format: (imports) => `${imports}\n`,
    offset: moduleImportOffset(code),
  }),
  parse: (code, filename) => parseAnalog(code, filename),
};
