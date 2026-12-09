import { extractMessages, parseSource } from "@i18n-works/compiler";

import { svelteAdapter, svelteImportOffset } from "../src/index.js";

const ADAPTERS = [svelteAdapter];

describe("svelteImportOffset", () => {
  it("places imports just after the opening tag of the instance script", () => {
    const code = '<script lang="ts">\nconst a = 1;\n</script>\n<p>{a}</p>';
    expect(code.slice(svelteImportOffset(code, "Counter.svelte"))).toBe("\nconst a = 1;\n</script>\n<p>{a}</p>");
  });

  it("places imports in the module script when there is no instance script", () => {
    const code = '<script context="module">\nexport const a = 1;\n</script>\n<p>hi</p>';
    expect(code.slice(svelteImportOffset(code, "Counter.svelte"))).toBe("\nexport const a = 1;\n</script>\n<p>hi</p>");
  });

  it("falls back to the start of a component without any script", () => {
    expect(svelteImportOffset("<p>hi</p>", "Counter.svelte")).toBe(0);
  });
});

describe("parsing Svelte components", () => {
  it("splits a Svelte component into its script and markup regions", () => {
    const { regions } = parseSource("<script>const a = 1;</script>\n<p>{a}</p>", "Counter.svelte", ADAPTERS);
    expect(regions).toHaveLength(2);
  });

  it("names the file when a Svelte component is invalid", () => {
    expect(() => parseSource("<script>const = ;</script>", "Broken.svelte", ADAPTERS)).toThrow(/^Broken\.svelte: /u);
  });
});

describe("extracting from Svelte files", () => {
  it("extracts t() calls from a Svelte script and its markup, named after the component", () => {
    const code = `<script lang="ts">\n  import { t } from "virtual:i18n-works";\n  const label = t("Save");\n</script>\n\n<button title={t("Close")}>{t("Open")}</button>\n`;
    const messages = extractMessages(code, "Counter.svelte", undefined, ADAPTERS);
    expect(messages.map((m) => [m.source, m.component, code.slice(m.start, m.end)])).toStrictEqual([
      ["Save", "Counter", 't("Save")'],
      ["Close", "Counter", 't("Close")'],
      ["Open", "Counter", 't("Open")'],
    ]);
  });

  it("names module script code by the module scope and markup by the component", () => {
    const code = `<script context="module">\n  import { t } from "virtual:i18n-works";\n  export const title = t("Module");\n</script>\n<p>{t("Markup")}</p>\n`;
    const messages = extractMessages(code, "Mod.svelte", undefined, ADAPTERS);
    expect(messages.map((m) => [m.source, m.component])).toStrictEqual([
      ["Module", "<module>"],
      ["Markup", "Mod"],
    ]);
  });

  it("reports the values of a Svelte markup call with their exact range", () => {
    const code = `<script>\n  import { t } from "virtual:i18n-works";\n</script>\n<p>{t("{count} files", { count })}</p>\n`;
    const [message] = extractMessages(code, "Files.svelte", undefined, ADAPTERS);
    expect(code.slice(message.valuesStart, message.end - 1)).toBe("{ count }");
  });

  it("skips Svelte files that do not import the runtime module", () => {
    expect(extractMessages('<p>{t("Plain")}</p>', "Plain.svelte", undefined, ADAPTERS)).toStrictEqual([]);
  });
});
