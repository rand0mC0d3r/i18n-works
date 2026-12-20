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

async function setupAstroProject(root: string, fileName: string, source: string): Promise<{ astroFile: string; runner: ReturnType<typeof createBundlerRunner> }> {
  const astroFile = path.join(root, "src", fileName);
  await writeFile(astroFile, source);
  await writeFile(path.join(root, "i18n-works.config.js"), "export default {};\n");
  return { astroFile, runner: createBundlerRunner(() => Promise.resolve(OPTIONS)) };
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
    const { astroFile, runner } = await setupAstroProject(root, "Button.astro", ASTRO_SOURCE);
    const session = await runner.ensureSynced(root);
    const entry = requireFirstEntry(session.syncer.state.fileMessages.get(astroFile));
    await writeFile(
      path.join(root, ".i18n-works", "locales", "de.json"),
      JSON.stringify({ messages: { [entry.id]: "Speichern" }, sources: { [entry.id]: entry.source } }),
    );
    await runner.ensureSynced(root);

    const runSync = vi.spyOn(session.syncer, "runSync");
    const forwardSlashId = `${astroFile.split(path.sep).join("/")}?astro&type=script`;
    const warn = vi.fn<(message: string) => void>();
    const output = await transformFile(session, ASTRO_COMPILED, forwardSlashId, warn);

    expect(runSync).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(0);
    expect(output?.code).toContain('"Speichern"');
  });

  it("skips re-indexing and returns null for compiled Astro modules without the runtime import", async () => {
    const { astroFile, runner } = await setupAstroProject(root, "Static.astro", `<span>Static</span>\n`);
    const session = await runner.ensureSynced(root);
    const runSync = vi.spyOn(session.syncer, "runSync");
    const warn = vi.fn<(message: string) => void>();

    const output = await transformFile(session, "export function render() { return 'Static'; }\n", astroFile, warn);

    expect(output).toBeNull();
    expect(runSync).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});

describe("transformFile stale compiled Astro modules", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-transform-"));
    await mkdir(path.join(root, "src"));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("re-indexes once when a compiled Astro module has a message not yet in the index", async () => {
    const { astroFile, runner } = await setupAstroProject(root, "Updated.astro", ASTRO_SOURCE);
    const session = await runner.ensureSynced(root);
    await writeFile(astroFile, `---\nimport { t } from "virtual:i18n-works";\n---\n<span>{t("Cancel")}</span>\n`);
    const runSync = vi.spyOn(session.syncer, "runSync");
    const warn = vi.fn<(message: string) => void>();

    const compiled = `import { t } from "virtual:i18n-works";\nexport function render() { return t("Cancel"); }\n`;
    const output = await transformFile(session, compiled, astroFile, warn);

    expect(runSync).toHaveBeenCalledTimes(1);
    expect(warn).not.toHaveBeenCalled();
    expect(output?.code).toContain('"Cancel"');
  });
});
