import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { extractMessages } from "@i18n-works/compiler";

import { analogAdapter, findExternalTemplates, parseAnalog } from "../src/index.js";
import type { AngularTemplateParser, AngularTemplateParseResult } from "../src/index.js";

function buildReceiver(
  receiverPart: string,
  exprStart: number,
): { name?: string; span: { end: number; start: number } } {
  if (receiverPart === "") return { span: { end: exprStart, start: exprStart } };
  if (receiverPart === "this") return { span: { end: exprStart + 4, start: exprStart } };
  return { name: receiverPart, span: { end: exprStart + receiverPart.length, start: exprStart } };
}

function makeMockParser(template: string): AngularTemplateParseResult {
  const nodes: unknown[] = [];
  for (const match of template.matchAll(/\{\{\s*([\s\S]*?)\s*\}\}/gu)) {
    const [raw, group] = match;
    const expr = group.trim();
    const exprStart = raw.indexOf(expr);
    const paren = expr.indexOf("(");
    if (paren === -1) continue;
    const callee = expr.slice(0, paren).trim();
    const dot = callee.lastIndexOf(".");
    const propName = dot === -1 ? callee : callee.slice(dot + 1);
    const receiverPart = dot === -1 ? "" : callee.slice(0, dot);
    nodes.push({
      children: [
        {
          value: {
            ast: {
              expressions: [
                {
                  args: [{}],
                  receiver: {
                    name: propName,
                    receiver: buildReceiver(receiverPart, exprStart),
                    span: { end: exprStart + callee.length, start: exprStart },
                  },
                  sourceSpan: { end: match.index + exprStart + expr.length, start: match.index + exprStart },
                  span: { end: exprStart + expr.length, start: exprStart },
                },
              ],
            },
            source: raw,
          },
        },
      ],
    });
  }
  return { errors: null, nodes };
}

const mockParse: AngularTemplateParser = (template) => makeMockParser(template);
const parseWithMsgError: AngularTemplateParser = () => ({
  errors: [{ msg: "Unexpected closing tag", toString: () => "ignored" }],
  nodes: [],
});
const parseWithStringError: AngularTemplateParser = () => ({
  errors: [{ toString: () => "Template syntax error" }],
  nodes: [],
});

const INLINE_TEMPLATE_COMPONENT = `
  import { Component as NgComponent } from "@angular/core";
  import { t, tt as plural, tauto } from "virtual:i18n-works";

  @NgComponent({
    selector: "app-demo",
    template: \`
      <h1>{{ translate("Welcome") }}</h1>
      <p>{{ this.t("Hello, {name}", { name: user }) }}</p>
      <p>{{ p("{count} items", { count: n }) }}</p>
      <p>{{ h("Draft", "status badge") }}</p>
      <p>{{ other.translate("Ignored") }}</p>
    \`,
  })
  export class DemoComponent {
    protected readonly translate = t;
    protected readonly p = plural;
    protected readonly h = tauto;
    protected readonly t: typeof t;
    readonly label = t("Class field");
    constructor() {
      this.t = t;
    }
  }
`;

describe("parseAnalog basics", () => {
  it("parses plain TypeScript files without requiring @angular/compiler", () => {
    const code = `import { t } from "virtual:i18n-works";\nexport const label = t("Save");\n`;
    const messages = extractMessages(code, "plain.ts", undefined, [analogAdapter]);

    expect(messages.map((message) => message.source)).toStrictEqual(["Save"]);
  });

  it("skips template parsing when a file has no runtime import or no bound class members", () => {
    const noBinding = `
      import { Component } from "@angular/core";
      import { t } from "virtual:i18n-works";
      @Component({ template: "{{ t('Hidden') }}" })
      export class Box {
        readonly title = t("Visible");
      }
    `;
    const spy = vi.fn<AngularTemplateParser>(mockParse);

    expect(parseAnalog("export const plain = 1;", "plain.ts", spy)).toHaveLength(1);
    expect(parseAnalog(noBinding, "box.ts", spy)).toHaveLength(1);
    expect(spy).not.toHaveBeenCalled();
  });

  it("places injected imports after hashbang lines and directive prologues", () => {
    const plain = `import { t } from "virtual:i18n-works";\n`;
    const withDirectives = `#!/usr/bin/env node\n"use strict";\nimport { t } from "virtual:i18n-works";\n`;
    const bareHashbang = "#!/usr/bin/env node";
    const plainSlot = analogAdapter.importSlot(plain, "a.ts");
    const directiveSlot = analogAdapter.importSlot(withDirectives, "b.ts");
    const bareSlot = analogAdapter.importSlot(bareHashbang, "c.ts");

    expect(plainSlot.offset).toBe(0);
    expect(plainSlot.format("import x from 'y';")).toBe("import x from 'y';\n");
    expect(directiveSlot.offset).toBe('#!/usr/bin/env node\n"use strict";\n'.length);
    expect(bareSlot.offset).toBe(bareHashbang.length);
  });
});

describe("parseAnalog ignored decorators", () => {
  it("ignores non-component decorators, dynamic templates and components without templates", () => {
    const code = `
      import { Component, Injectable } from "@angular/core";
      import { getLocale, t } from "virtual:i18n-works";
      const dynamic = "x";
      @Injectable()
      @Component()
      @Component({ selector: "empty", template: \`\${dynamic}\` })
      export class Ignored {
        protected readonly t = t;
        readonly loc = getLocale();
      }
    `;
    const spy = vi.fn<AngularTemplateParser>(mockParse);

    expect(parseAnalog(code, "ignored.ts", spy)).toHaveLength(1);
    expect(findExternalTemplates(`import { getLocale } from "virtual:i18n-works";`, "loc.ts")).toStrictEqual([]);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe("parseAnalog templates", () => {
  it("extracts calls from inline templates, aliased bindings, constructor assignments and this.t", () => {
    const regions = parseAnalog(INLINE_TEMPLATE_COMPONENT, "demo.component.ts", mockParse);
    const messages = extractMessages(INLINE_TEMPLATE_COMPONENT, "demo.component.ts", { regions });

    expect(messages.map((message) => [message.source, message.component])).toStrictEqual([
      ["Welcome", "DemoComponent"],
      ["Hello, {name}", "DemoComponent"],
      ["{count} items", "DemoComponent"],
      ["Draft", "DemoComponent"],
      ["Class field", "<module>"],
    ]);
  });

  it("extracts calls from external templateUrl files and discovers their paths", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-analog-adapter-"));
    try {
      const htmlPath = path.join(dir, "card.component.html");
      const tsPath = path.join(dir, "card.component.ts");
      await writeFile(htmlPath, `<h2>{{ t("Card heading") }}</h2>`, "utf8");
      const code = `
        import * as ng from "@angular/core";
        import { t } from "virtual:i18n-works";
        @ng.Component({ templateUrl: "./card.component.html" })
        export default class {
          protected readonly t = t;
        }
      `;
      await writeFile(tsPath, code, "utf8");

      expect(findExternalTemplates(code, tsPath)).toStrictEqual([htmlPath]);
      expect(findExternalTemplates("export const x = 1;", tsPath)).toStrictEqual([]);

      const regions = parseAnalog(code, tsPath, mockParse);
      const messages = extractMessages(code, tsPath, { regions });

      expect(messages.map((message) => [message.source, message.component])).toStrictEqual([
        ["Card heading", "card.component"],
      ]);
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });
});

describe("parseAnalog errors", () => {
  it("throws SyntaxError when Angular template parsing reports errors", () => {
    const code = `
      import { Component } from "@angular/core";
      import { t } from "virtual:i18n-works";
      @Component({ template: "{{ t('Bad') }}" })
      export class Broken {
        protected readonly t = t;
      }
    `;

    expect(() => parseAnalog(code, "broken.ts", parseWithMsgError)).toThrow("broken.ts: Unexpected closing tag");
    expect(() => parseAnalog(code, "broken.ts", parseWithStringError)).toThrow("broken.ts: Template syntax error");
  });

  it("throws a clear install hint when @angular/compiler is missing", async () => {
    const code = `
      import { Component } from "@angular/core";
      import { t } from "virtual:i18n-works";
      @Component({ template: "{{ t('Save') }}" })
      export class MissingCompiler {
        protected readonly t = t;
      }
    `;

    const dir = await mkdtemp(path.join(os.tmpdir(), "i18n-works-analog-missing-compiler-"));
    try {
      expect(() => parseAnalog(code, path.join(dir, "app.ts"))).toThrow(
        'AnalogJS files need the "@angular/compiler" package.',
      );
    } finally {
      await rm(dir, { force: true, recursive: true });
    }
  });
});
