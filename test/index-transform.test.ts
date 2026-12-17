import { extractMessages, transformSource } from "@i18n-works/compiler";
import type { ResolvedMessage } from "@i18n-works/core";
import { astroAdapter } from "@i18n-works/framework-astro";
import { svelteAdapter } from "@i18n-works/framework-svelte";
import { vueAdapter } from "@i18n-works/framework-vue";
import { parse } from "vue/compiler-sfc";

import { SOURCE } from "./index.helpers.js";

const ADAPTERS = [svelteAdapter, vueAdapter, astroAdapter];

function withIds(messages: ReturnType<typeof extractMessages>): ResolvedMessage[] {
  return messages.map((m, i) => ({ ...m, id: `msg_${i}` }));
}

describe("transformSource in build mode", () => {
  const messages = withIds(extractMessages(SOURCE, "App.tsx"));
  const catalog = { msg_0: "Datei speichern", msg_1: "Speichern" };

  it("bakes the selected locale into the code in build mode", () => {
    const { code } = transformSource(SOURCE, "App.tsx", messages, "de", catalog);
    expect(code).toContain('"Datei speichern"');
    expect(code).toContain('"Speichern"');
    expect(code).not.toContain("__i18nWorksT(");
  });

  it("keeps the source text for messages without a translation in build mode", () => {
    const { code } = transformSource(SOURCE, "App.tsx", messages, "de", { msg_0: "Datei speichern" });
    expect(code).toContain('"Datei speichern"');
    expect(code).toContain('"Save"');
  });

  it("emits the source text, ignoring catalogues, when building the source locale", () => {
    const { code } = transformSource(SOURCE, "App.tsx", messages, "en", catalog);
    expect(code).toContain('"Save the file"');
    expect(code).not.toContain('"Datei speichern"');
  });

  it("emits the catalogue text for a hinted message when building the source locale", () => {
    const [first, second] = messages;
    const { code } = transformSource(SOURCE, "App.tsx", [{ ...first, hint: "Be very formal" }, second], "en", {
      msg_0: "Most gracious greetings.",
    });
    expect(code).toContain('"Most gracious greetings."');
    expect(code).toContain('"Save"');
  });

  it("escapes translated text so it cannot break out of its string literal in build mode", () => {
    const payload = 'He said "hi" \\ </script>';
    const { code } = transformSource(SOURCE, "App.tsx", messages, "de", { msg_0: payload });
    expect(code).toContain(JSON.stringify(payload));
  });
});

describe("transformSource in runtime mode", () => {
  const messages = withIds(extractMessages(SOURCE, "App.tsx"));
  const catalog = { msg_0: "Datei speichern", msg_1: "Speichern" };

  it("emits runtime lookups with the source as fallback in runtime mode", () => {
    const { code } = transformSource(SOURCE, "App.tsx", messages, "de", catalog, true);
    expect(code).toContain('import { lookup as __i18nWorksT } from "virtual:i18n-works"');
    expect(code).toContain('__i18nWorksT("msg_0", "Save the file")');
    expect(code).toContain('__i18nWorksT("msg_1", "Save")');
    expect(code).not.toContain('"Datei speichern"');
  });

  it("leaves the code untouched when there are no messages", () => {
    const code = `export const x = 1;\n`;
    const result = transformSource(code, "x.ts", [], "de", {}, true);
    expect(result.code).toBe(code);
  });

  it("inserts imports after a hashbang and a use client directive", () => {
    for (const prefix of ["#!/usr/bin/env node\n", '"use client";\n', '#!/usr/bin/env node\n"use client";\n']) {
      const source = prefix + SOURCE;
      const sourceMessages = withIds(extractMessages(source, "App.tsx"));
      const { code } = transformSource(source, "App.tsx", sourceMessages, "de", catalog, true);
      expect(code.slice(prefix.length)).toMatch(/^import \{ lookup as __i18nWorksT \} from "virtual:i18n-works";\n/u);
    }
  });
});

interface AstProp {
  arg?: { content: string };
  children?: AstProp[];
  exp?: { content: string };
  name?: string;
  props?: AstProp[];
}

const boundExpressions = (node: AstProp | undefined, arg: string): string[] => {
  const own = (node?.props ?? []).filter((prop) => prop.arg?.content === arg).map((prop) => prop.exp?.content ?? "");
  return [...own, ...(node?.children ?? []).flatMap((child) => boundExpressions(child, arg))];
};

const values = (code: string, filename: string): string => {
  const found = withIds(extractMessages(code, filename, undefined, ADAPTERS));
  return transformSource(code, filename, found, "de", { msg_0: "{count} Dateien" }, false, "en", true, ADAPTERS).code;
};

describe("transformSource in Svelte files", () => {
  it("injects the format import inside the Svelte instance script", () => {
    const code = `<script lang="ts">\n  import { t } from "virtual:i18n-works";\n</script>\n<p>{t("{count} files", { count: 2 })}</p>\n`;
    const out = values(code, "Files.svelte");
    const injected = out.indexOf("import { formatMessage");
    expect(injected).toBeGreaterThan(out.indexOf("<script"));
    expect(injected).toBeLessThan(out.indexOf("</script>"));
    expect(out).toContain('"{count} Dateien"');
  });
});

describe("transformSource in Vue files", () => {
  it("injects the format import inside the Vue setup script", () => {
    const code = `<script setup lang="ts">\n  import { t } from "virtual:i18n-works";\n</script>\n<template><p>{{ t("{count} files", { count: 2 }) }}</p></template>\n`;
    const out = values(code, "Files.vue");
    const injected = out.indexOf("import { formatMessage");
    expect(injected).toBeGreaterThan(out.indexOf("<script"));
    expect(injected).toBeLessThan(out.indexOf("</script>"));
    expect(out).toContain('"{count} Dateien"');
  });

  it("keeps a translation with quotes intact inside a quoted Vue attribute", () => {
    const code = `<script setup>\n  import { t } from "virtual:i18n-works";\n</script>\n<template><p :title="t('Save')">x</p></template>\n`;
    const found = withIds(extractMessages(code, "Save.vue", undefined, ADAPTERS));
    const { code: out } = transformSource(
      code,
      "Save.vue",
      found,
      "de",
      { msg_0: 'Sichern "jetzt"' },
      false,
      "en",
      true,
      ADAPTERS,
    );
    const { descriptor, errors } = parse(out, { filename: "Save.vue" });
    expect(errors).toStrictEqual([]);
    expect(boundExpressions(descriptor.template?.ast as unknown as AstProp, "title")).toStrictEqual([
      '"Sichern \\"jetzt\\""',
    ]);
  });
});

describe("transformSource in Astro and Svelte files", () => {
  it("injects the format import inside the Astro frontmatter", () => {
    const code = `---\nimport { t } from "virtual:i18n-works";\n---\n<p>{t("{count} files", { count: 2 })}</p>\n`;
    const out = values(code, "Files.astro");
    expect(
      out.startsWith('---\nimport { formatMessage as __i18nWorksFormat } from "@i18n-works/runtime";'),
    ).toBeTruthy();
    expect(out).toContain('"{count} Dateien"');
  });

  it("injects runtime lookups into a Svelte script that uses the runtime", () => {
    const code = `<script>\n  import { t } from "virtual:i18n-works";\n  const label = t("Save");\n</script>\n<p>{label}</p>\n`;
    const found = withIds(extractMessages(code, "Save.svelte", undefined, ADAPTERS));
    const { code: out } = transformSource(code, "Save.svelte", found, "de", {}, true, "en", true, ADAPTERS);
    expect(out).toContain('import { lookup as __i18nWorksT } from "virtual:i18n-works";');
    expect(out.indexOf("import { lookup")).toBeLessThan(out.indexOf("const label"));
  });
});

describe("t() call sites", () => {
  const CODE = `import { t } from "virtual:i18n-works";\nconst items = [{ label: t("Shared with your team"), size: "12 KB" }, { label: "Private" }];\nexport const App = () => <p>{items.length}</p>;\n`;
  const messages = withIds(extractMessages(CODE, "Items.tsx"));

  it("extracts only the string passed to t()", () => {
    expect(messages.map((m) => m.source)).toStrictEqual(["Shared with your team"]);
  });

  it("uses the catalogue translation in build mode", () => {
    const { code } = transformSource(CODE, "Items.tsx", messages, "de", { msg_0: "Mit deinem Team geteilt" });
    expect(code).toContain('"Mit deinem Team geteilt"');
    expect(code).toContain('"Private"');
    expect(code).toContain('"12 KB"');
  });

  it("emits a runtime lookup in runtime mode", () => {
    const { code } = transformSource(CODE, "Items.tsx", messages, "de", {}, true);
    expect(code).toContain('__i18nWorksT("msg_0", "Shared with your team")');
    expect(code).toContain('"Private"');
  });
});

describe("t() calls with values", () => {
  const CODE = `import { t } from "virtual:i18n-works";\nexport const App = ({ count }) => <p>{t("{count, plural, one {# file} other {# files}}", { count })}</p>;\n`;
  const messages = withIds(extractMessages(CODE, "Files.tsx"));

  it("formats the translation with the values in build mode and imports the formatter", () => {
    const { code } = transformSource(CODE, "Files.tsx", messages, "de", {
      msg_0: "{count, plural, one {# Datei} other {# Dateien}}",
    });
    expect(code).toContain('import { formatMessage as __i18nWorksFormat } from "@i18n-works/runtime";');
    expect(code).toContain('__i18nWorksFormat("{count, plural, one {# Datei} other {# Dateien}}", "de", { count })');
  });

  it("passes the values to lookup in runtime mode", () => {
    const { code } = transformSource(CODE, "Files.tsx", messages, "de", {}, true);
    expect(code).toContain('__i18nWorksT("msg_0", "{count, plural, one {# file} other {# files}}", { count })');
    expect(code).not.toContain("__i18nWorksFormat");
  });
});

describe("tt() calls", () => {
  const CODE = `import { tt } from "virtual:i18n-works";\nexport const App = ({ count }) => <p>{tt("{count} items", { count })}</p>;\n`;
  const messages = withIds(extractMessages(CODE, "Items.tsx"));

  it("formats build-mode auto-plural fallbacks with the target locale", () => {
    const { code } = transformSource(CODE, "Items.tsx", messages, "de", {
      msg_0: "{count, plural, =0 {Keine Elemente} one {# Element} other {# Elemente}}",
    });
    expect(code).toContain("formatAutoPluralMessage");
    expect(code).toContain("__i18nWorksFormatAutoPlural");
  });

  it("uses the auto-plural runtime lookup in runtime mode", () => {
    const { code } = transformSource(CODE, "Items.tsx", messages, "de", {}, true);
    expect(code).toContain("lookupAutoPlural");
    expect(code).toContain("__i18nWorksLookupAutoPlural");
  });
});
