import { extractMessages, parseSource } from "@i18n-works/compiler";

import { parseVue, vueAdapter, vueImportOffset } from "../src/index.js";

const ADAPTERS = [vueAdapter];

describe("vueImportOffset", () => {
  it("places imports just after the opening tag of the setup script", () => {
    const code = '<script setup lang="ts">\nconst a = 1;\n</script>\n<template>{{ a }}</template>';
    expect(code.slice(vueImportOffset(code, "Counter.vue"))).toBe(
      "\nconst a = 1;\n</script>\n<template>{{ a }}</template>",
    );
  });

  it("places imports in the plain script when there is no setup script", () => {
    const code = "<script>\nexport default {};\n</script>\n<template><p>hi</p></template>";
    expect(code.slice(vueImportOffset(code, "Counter.vue"))).toBe(
      "\nexport default {};\n</script>\n<template><p>hi</p></template>",
    );
  });

  it("falls back to the start of a component without any script", () => {
    expect(vueImportOffset("<template><p>hi</p></template>", "Counter.vue")).toBe(0);
  });
});

describe("parsing Vue components", () => {
  it("names the file when a Vue component is invalid", () => {
    expect(() => parseSource("<template><p></template>", "Broken.vue", ADAPTERS)).toThrow(/^Broken\.vue: /u);
  });

  it("names the file when a script in a Vue component is invalid", () => {
    expect(() => parseVue("<script setup>\nconst = ;\n</script>", "Broken.vue")).toThrow(/^Broken\.vue: /u);
  });
});

describe("extracting from Vue files", () => {
  it("extracts t() calls from a setup script and its template, named after the component", () => {
    const code = [
      '<script setup lang="ts">',
      '  import { t } from "virtual:i18n-works";',
      '  const label = t("Save");',
      "</script>",
      "",
      '<template><button :title="t(\'Close\')">{{ t("Open") }}</button></template>',
      "",
    ].join("\n");
    const messages = extractMessages(code, "Counter.vue", undefined, ADAPTERS);
    expect(messages.map((m) => [m.source, m.component, code.slice(m.start, m.end)])).toStrictEqual([
      ["Save", "Counter", 't("Save")'],
      ["Close", "Counter", "t('Close')"],
      ["Open", "Counter", 't("Open")'],
    ]);
  });

  it("names a plain script beside a setup script as module code, and a lone plain script after the file", () => {
    const both = [
      '<script>\n  import { t } from "virtual:i18n-works";\n  export const title = t("Module");\n</script>',
      '<script setup>\n  const label = t("Setup");\n</script>',
    ].join("\n");
    expect(extractMessages(both, "Both.vue", undefined, ADAPTERS).map((m) => [m.source, m.component])).toStrictEqual([
      ["Module", "<module>"],
      ["Setup", "Both"],
    ]);

    const lone =
      '<script>\n  import { t } from "virtual:i18n-works";\n  export default { title: t("Options") };\n</script>';
    expect(extractMessages(lone, "Options.vue", undefined, ADAPTERS).map((m) => [m.source, m.component])).toStrictEqual(
      [["Options", "Options"]],
    );
  });
});

describe("extracting Vue template expressions", () => {
  it("reads a v-for source and a v-on statement, but not the loop variables", () => {
    const code = [
      '<script setup>\n  import { t } from "virtual:i18n-works";\n</script>',
      '<template><li v-for="item in list" :key="item">{{ item }}</li>',
      '<button @click="count++; save(t(\'Saved\'))">{{ t("Go") }}</button></template>',
      "",
    ].join("\n");
    const messages = extractMessages(code, "List.vue", undefined, ADAPTERS);
    expect(messages.map((m) => m.source)).toStrictEqual(["Saved", "Go"]);
    expect(messages.map((m) => code.slice(m.start, m.end))).toStrictEqual(["t('Saved')", 't("Go")']);
  });

  it("reports the values of a template call with their exact range", () => {
    const code = [
      '<script setup>\n  import { t } from "virtual:i18n-works";\n</script>',
      '<template><p>{{ t("{count} files", { count }) }}</p></template>',
      "",
    ].join("\n");
    const [message] = extractMessages(code, "Files.vue", undefined, ADAPTERS);
    expect(code.slice(message.valuesStart, message.end - 1)).toBe("{ count }");
  });

  it("ignores slot bindings, valueless directives, empty interpolations, and plain attributes", () => {
    const code = [
      '<script setup>\n  import { t } from "virtual:i18n-works";\n</script>',
      '<template><Comp v-slot="{ item }"><p class="note" v-once>{{ }}</p><button @click.prevent>{{ t("Keep") }}</button></Comp></template>',
      "",
    ].join("\n");
    const messages = extractMessages(code, "Slots.vue", undefined, ADAPTERS);
    expect(messages.map((m) => m.source)).toStrictEqual(["Keep"]);
  });

  it("skips Vue files that do not import the runtime module", () => {
    expect(
      extractMessages("<template><p>{{ t('Plain') }}</p></template>", "Plain.vue", undefined, ADAPTERS),
    ).toStrictEqual([]);
  });
});

describe("fitting replacements into Vue attributes", () => {
  it("escapes a replacement that lands in a double-quoted or single-quoted attribute", () => {
    const code = [
      '<script setup>\n  import { t } from "virtual:i18n-works";\n</script>',
      "<template><p :title=\"t('Save')\" :alt='t(\"Load\")'>x</p></template>",
      "",
    ].join("\n");
    const fit = (offset: number, expression: string): string | undefined =>
      vueAdapter.fitExpression?.(code, "Save.vue", offset, expression);
    expect(fit(code.indexOf("t('Save')"), 'lookup("a", "Save")')).toBe("lookup(&quot;a&quot;, &quot;Save&quot;)");
    expect(fit(code.indexOf('t("Load")'), 'lookup("b", "Don\'t")')).toBe('lookup("b", "Don&apos;t")');
  });

  it("leaves replacements in script or text context untouched, and escapes ampersands in attributes", () => {
    const code = [
      '<script setup>\n  import { t } from "virtual:i18n-works";\n  const label = t("Save");\n</script>',
      '<template><p :title="t(\'A & B\')">{{ t("Go") }}</p></template>',
      "",
    ].join("\n");
    expect(vueAdapter.fitExpression?.(code, "Save.vue", code.indexOf('t("Save")'), '"Save"')).toBe('"Save"');
    expect(vueAdapter.fitExpression?.(code, "Save.vue", code.indexOf('t("Go")'), '"Go"')).toBe('"Go"');
    expect(vueAdapter.fitExpression?.(code, "Save.vue", code.indexOf("t('A"), 'a && "b"')).toBe(
      "a &amp;&amp; &quot;b&quot;",
    );
  });

  it("leaves replacements untouched when a Vue component has no template block", () => {
    const code = '<script setup>\n  import { t } from "virtual:i18n-works";\n  const label = t("Only");\n</script>';
    expect(vueAdapter.fitExpression?.(code, "NoTemplate.vue", code.indexOf('t("Only")'), '"Only"')).toBe('"Only"');
  });
});
