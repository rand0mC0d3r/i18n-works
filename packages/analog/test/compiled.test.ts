import type { ResolvedMessage } from "@i18n-works/core";

import { extractCompiledMessages, remapResolvedMessages } from "../src/index.js";

const COMPILED_COMPONENT = `
import { t, tt, tauto } from "virtual:i18n-works";
import * as i0 from "@angular/core";
const _c0 = a0 => ({ name: a0 });
const _c1 = a0 => ({ count: a0 });
function AppComponent_Conditional_Template(rf, ctx) {
  if (rf & 2) {
    const ctx_r0 = i0.ɵɵnextContext();
    i0.ɵɵtextInterpolate(ctx_r0.tt("{count} items", i0.ɵɵpureFunction1(1, _c1, ctx_r0.count())));
  }
}
export class AppComponent {
  t = t;
  tt = tt;
  hint = tauto("Dashboard", "Navigation heading");
  title = t("Welcome to Analog");
  label() {
    return this.t("Save");
  }
  static ɵcmp = i0.ɵɵdefineComponent({
    template: function AppComponent_Template(rf, ctx) {
      if (rf & 2) {
        i0.ɵɵproperty("title", ctx.t("Save document"));
        i0.ɵɵtextInterpolate(ctx.t("Hello, {name}", i0.ɵɵpureFunction1(2, _c0, ctx.user())));
        i0.ɵɵtextInterpolate(ctx.t("12345"));
        i0.ɵɵtextInterpolate(other.unknown("Ignored"));
      }
    }
  });
}
`;

const ALIASED_COMPONENT = `
import { t as tr, tt as pl, tauto as au } from "virtual:i18n-works";
export class Card {
  constructor() {
    this.translate = tr;
    this.auto = au;
    this.plural = pl;
  }
  render(ctx) {
    return [
      ctx.translate("Title"),
      ctx.auto("Hello, {name}", { name: "Ada" }, "warm greeting"),
      ctx.plural("{count} files", { count: 2 }, "file count"),
      tr("Too", {}, "many", "args"),
      tr("Spread", ...args),
      au("Bad hint", {}, 42),
    ];
  }
}
`;

describe("extractCompiledMessages", () => {
  it("extracts direct and Angular Ivy member calls from compiled JavaScript", () => {
    const messages = extractCompiledMessages(COMPILED_COMPONENT, "app.component.ts");

    expect(messages.map((message) => [message.source, message.autoPlural, message.hint])).toStrictEqual([
      ["{count} items", true, undefined],
      ["Dashboard", undefined, "Navigation heading"],
      ["Welcome to Analog", undefined, undefined],
      ["Save", undefined, undefined],
      ["Save document", undefined, undefined],
      ["Hello, {name}", undefined, undefined],
    ]);
    expect(messages[0].valuesStart).toBeGreaterThan(messages[0].start);
    expect(messages[5].valuesStart).toBeGreaterThan(messages[5].start);
  });

  it("handles aliased imports, constructor bindings and tauto with values plus hint", () => {
    const messages = extractCompiledMessages(ALIASED_COMPONENT, "card.ts");

    expect(messages.map((message) => [message.source, message.hint, message.autoPlural])).toStrictEqual([
      ["Title", undefined, undefined],
      ["Hello, {name}", "warm greeting", undefined],
      ["{count} files", "file count", true],
    ]);
  });

  it("returns empty for modules without translate imports and throws on invalid ICU", () => {
    expect(extractCompiledMessages("export const x = 1;", "plain.ts")).toStrictEqual([]);
    expect(extractCompiledMessages(`import { getLocale } from "virtual:i18n-works";`, "locale.ts")).toStrictEqual([]);
    const bad = `import { t } from "virtual:i18n-works";\nexport const bad = t("Broken {unclosed", { unclosed: 1 });`;

    expect(() => extractCompiledMessages(bad, "bad.ts")).toThrow("bad.ts: t() message is not valid ICU MessageFormat");
  });
});

describe("remapResolvedMessages", () => {
  it("pairs compiled calls with indexed IDs by component first, then fallback order, and reuses last ID", () => {
    const compiled = extractCompiledMessages(
      `
      import { t } from "virtual:i18n-works";
      function First() { return t("Save"); }
      function Second_Template() { return t("Save"); }
      function Extra_Template() { return t("Save"); }
      function Unknown() { return t("Unindexed"); }
      `,
      "app.ts",
    );
    const indexed: ResolvedMessage[] = [
      { ...compiled[1], component: "Second", id: "msg_second" },
      { ...compiled[0], component: "First", id: "msg_first" },
    ];
    const remapped = remapResolvedMessages(compiled, indexed);

    expect(remapped.map((message) => [message.component, message.id, message.start])).toStrictEqual([
      ["First", "msg_first", compiled[0].start],
      ["Second_Template", "msg_second", compiled[1].start],
      ["Extra_Template", "msg_second", compiled[2].start],
    ]);
  });
});
