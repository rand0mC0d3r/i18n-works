import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { createBundlerRunner } from "@i18n-works/unplugin";

const ENTRY = `import { t } from "virtual:i18n-works";\nconsole.log(t("Save"));\n`;
const CONFIG = `export default { locales: ["en", "de"], sourceLocale: "en", failOnMissingProvider: false };\n`;
const OPTIONS = { failOnMissingProvider: false, locales: ["en", "de"], sourceLocale: "en" };

async function createRunnerProject(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-runner-"));
  await mkdir(path.join(root, "src"));
  await writeFile(path.join(root, "src", "app.js"), ENTRY);
  await writeFile(path.join(root, "i18n-works.config.js"), CONFIG);
  return root;
}

async function seedGermanCatalogue(root: string): Promise<void> {
  const registry = JSON.parse(await readFile(path.join(root, ".i18n-works", "registry.json"), "utf8")) as {
    entries: Record<string, { id: string; source: string }>;
  };
  const [entry] = Object.values(registry.entries);
  await writeFile(
    path.join(root, ".i18n-works", "locales", "de.json"),
    JSON.stringify({ messages: { [entry.id]: "Speichern" }, sources: { [entry.id]: entry.source } }),
  );
}

describe("createBundlerRunner", () => {
  let root: string;

  beforeEach(async () => {
    root = await createRunnerProject();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("deduplicates concurrent syncs and reloads when catalogues, sourcemap, or reset() change state", async () => {
    const loadOptions = vi.fn<() => Promise<typeof OPTIONS>>(async () => {
      await Promise.resolve();
      return OPTIONS;
    });
    const runner = createBundlerRunner(loadOptions);

    const [first, second] = await Promise.all([runner.ensureSynced(root), runner.ensureSynced(root)]);
    expect(first).toBe(second);
    expect(loadOptions).toHaveBeenCalledTimes(1);

    await seedGermanCatalogue(root);
    const reloaded = await runner.ensureSynced(root, { sourcemap: true });
    expect(reloaded.syncer.state.catalogFiles["de"]).toContain("de.json");
    expect(loadOptions).toHaveBeenCalledTimes(1);

    runner.reset();
    await runner.ensureSynced(root);
    expect(loadOptions).toHaveBeenCalledTimes(2);
  });

  it("emits absolute, child-relative, and parent-relative catalogue specifiers in loadRuntimeCode", async () => {
    const runner = createBundlerRunner();
    const session = await runner.ensureSynced(root);

    expect(runner.loadRuntimeCode(session)).toContain(
      JSON.stringify(path.join(root, ".i18n-works", "locales", "de.json")),
    );
    expect(runner.loadRuntimeCode(session, { relativeTo: root })).toContain('import("./.i18n-works/locales/de.json")');
    expect(runner.loadRuntimeCode(session, { relativeTo: path.join(root, "src") })).toContain(
      'import("../.i18n-works/locales/de.json")',
    );
  });
});
