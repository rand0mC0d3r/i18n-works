import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { createBundlerRunner, transformFile } from "@i18n-works/build";

const ASTRO_SOURCE = `---\nimport { t } from "virtual:i18n-works";\n---\n<span>{t("Save")}</span>\n`;
const ASTRO_COMPILED = `import { t } from "virtual:i18n-works";\nexport function render() { return t("Save"); }\n`;
const OPTIONS = { failOnMissingProvider: false, locale: "de", locales: ["en", "de"], sourceLocale: "en" };

function requireFirstEntry<T>(entries: T[] | undefined): T {
  if (!entries || entries.length === 0) throw new Error("Expected at least one indexed entry.");
  return entries[0];
}

describe("transformFile", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-transform-"));
    await mkdir(path.join(root, "src"));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("matches forward-slash Vite ids and remaps compiled Astro modules", async () => {
    const astroFile = path.join(root, "src", "Button.astro");
    await writeFile(astroFile, ASTRO_SOURCE);
    await writeFile(path.join(root, "i18n-works.config.js"), "export default {};\n");

    const runner = createBundlerRunner(() => Promise.resolve(OPTIONS));
    const session = await runner.ensureSynced(root);
    const entry = requireFirstEntry(session.syncer.state.fileMessages.get(astroFile));
    await writeFile(
      path.join(root, ".i18n-works", "locales", "de.json"),
      JSON.stringify({ messages: { [entry.id]: "Speichern" }, sources: { [entry.id]: entry.source } }),
    );
    await runner.ensureSynced(root);

    const forwardSlashId = `${astroFile.split(path.sep).join("/")}?astro&type=script`;
    const warn = vi.fn<(message: string) => void>();
    const output = await transformFile(session, ASTRO_COMPILED, forwardSlashId, warn);

    expect(warn).toHaveBeenCalledTimes(0);
    expect(output?.code).toContain('"Speichern"');
  });
});
