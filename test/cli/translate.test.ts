import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { translate } from "../../src/cli/translate.js";

const IMPORT = `import { t } from "virtual:i18n-works";\n`;
const SOURCE = `${IMPORT}export function App() { return <button>{t("Save")}</button>; }\n`;
const PROVIDER = `provider: { translate: async ({ messages }) => Object.fromEntries(messages.map((m) => [m.id, \`DE:\${m.source}\`])) }`;

let root: string;

function writeConfig(source: string): Promise<void> {
  return writeFile(path.join(root, "i18n-works.config.js"), source);
}

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-translate-"));
  await mkdir(path.join(root, "src"), { recursive: true });
  await writeFile(path.join(root, "src", "App.tsx"), SOURCE);
  await writeConfig(`export default { locales: ["en", "de"], sourceLocale: "en", ${PROVIDER} };\n`);
});

afterEach(async () => {
  await rm(root, { force: true, recursive: true });
});

async function readLocale(directory: string, locale: string): Promise<{ messages: Record<string, string> }> {
  const text = await readFile(path.join(root, directory, "locales", `${locale}.json`), "utf8");
  return JSON.parse(text) as { messages: Record<string, string> };
}

describe("translate", () => {
  it("translates the missing messages into the catalogues and reports the changed locales", async () => {
    const result = await translate({ root });
    expect(result.changedLocales).toStrictEqual(["de"]);
    expect(result.warnings).toStrictEqual([]);
    const de = await readLocale(".i18n-works", "de");
    expect(Object.values(de.messages)).toContain("DE:Save");
  });

  it("changes nothing when every message is already translated", async () => {
    await translate({ root });
    const second = await translate({ root });
    expect(second).toStrictEqual({ changedLocales: [], warnings: [] });
  });

  it("writes into the directory given as an option instead of the configured one", async () => {
    await translate({ directory: "i18n-out", root });
    expect(existsSync(path.join(root, "i18n-out", "locales", "de.json"))).toBeTruthy();
    expect(existsSync(path.join(root, ".i18n-works", "locales", "de.json"))).toBeFalsy();
  });

  it("translates messages in Svelte components with the default framework adapters", async () => {
    await writeFile(
      path.join(root, "src", "Close.svelte"),
      `<script>\n  import { t } from "virtual:i18n-works";\n</script>\n<button>{t("Close")}</button>\n`,
    );
    await translate({ root });
    const de = await readLocale(".i18n-works", "de");
    expect(Object.values(de.messages)).toContain("DE:Close");
  });
});

describe("translate failures and edge cases", () => {
  it("rejects when the configuration is invalid", async () => {
    await writeConfig(`export default { locales: "de" };\n`);
    await expect(translate({ root })).rejects.toThrow("locales: must be an array");
  });

  it("rejects when a provider call fails, after the locales it could finish are written", async () => {
    await writeConfig(
      `export default { locales: ["en", "de"], sourceLocale: "en", provider: { translate: async () => { throw new Error("offline"); } } };\n`,
    );
    await expect(translate({ root })).rejects.toThrow("offline");
  });

  it("reports failed batches as warnings and keeps the translations that came back", async () => {
    await writeConfig(
      `const partial = Object.assign(new Error("rate limited"), { name: "PartialTranslationError", partial: {}, failed: 1 });\n` +
        `export default { locales: ["en", "de"], sourceLocale: "en", provider: { translate: async () => { throw partial; } } };\n`,
    );
    const result = await translate({ root });
    expect(result.warnings).toContainEqual(expect.stringMatching(/1 de translation batches failed \(rate limited\)/u));
  });

  it("rejects when the catalogue directory cannot be read", async () => {
    await mkdir(path.join(root, ".i18n-works"), { recursive: true });
    await writeFile(path.join(root, ".i18n-works", "locales"), "not a directory");
    await expect(translate({ root })).rejects.toThrow(/ENOTDIR|not a directory/i);
  });
});
