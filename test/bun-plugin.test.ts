import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import i18nWorks from "@i18n-works/bundler-bun";
import type { PluginBuilder } from "bun";

const ENTRY = `import { t } from "virtual:i18n-works";\nconsole.log(t("Save"));\n`;
const CONFIG = `export default { locales: ["en", "de"], sourceLocale: "en", failOnMissingProvider: false };\n`;

type LoadCallback = (args: { path: string }) => unknown;

/** Records the callbacks a plugin registers, so a test can run them the way Bun.build does. */
function fakeBuild(config: object): { builder: PluginBuilder; loads: LoadCallback[]; starts: (() => unknown)[] } {
  const loads: LoadCallback[] = [];
  const starts: (() => unknown)[] = [];
  const builder = {
    config,
    onLoad(_constraints: unknown, handler: LoadCallback): void {
      loads.push(handler);
    },
    onResolve(): undefined {
      return undefined;
    },
    onStart(handler: () => unknown): void {
      starts.push(handler);
    },
  };
  return { builder: builder as unknown as PluginBuilder, loads, starts };
}

/** Sets the plugin up with a build config, then runs its start callbacks, as a build does before it loads files. */
async function startBuild(config: object): Promise<ReturnType<typeof fakeBuild>> {
  const build = fakeBuild(config);
  await i18nWorks().setup(build.builder);
  for (const start of build.starts) await start();
  return build;
}

describe("bun plugin", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-bun-"));
    await mkdir(path.join(root, "src"));
    await writeFile(path.join(root, "src", "app.js"), ENTRY);
    await writeFile(path.join(root, "i18n-works.config.js"), CONFIG);
    vi.stubGlobal("Bun", {
      file: (file: string): { text: () => Promise<string> } => ({ text: () => readFile(file, "utf8") }),
      semver: { satisfies: () => true },
      version: "1.4.5",
    });
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    await rm(root, { force: true, recursive: true });
  });

  it("returns a plugin named i18n-works that takes no options", () => {
    expect(i18nWorks().name).toBe("i18n-works");
    expect(() => i18nWorks({ locales: ["en", "de"] } as never)).toThrow(/no longer takes options/u);
  });

  it("reads the options from the root that Bun.build is given, not the working directory", async () => {
    await startBuild({ root, sourcemap: "none" });
    await expect(readFile(path.join(root, ".i18n-works", "locales", "de.json"), "utf8")).resolves.toContain(
      '"messages"',
    );
  });

  it("serves a source map only when Bun's sourcemap option is on", async () => {
    const file = path.join(root, "src", "app.js");
    const loadApp = async (config: object): Promise<string> => {
      const build = await startBuild({ root, ...config });
      const result = (await build.loads[0]?.({ path: file })) as { contents: string };
      return result.contents;
    };
    await expect(loadApp({ sourcemap: "linked" })).resolves.toContain("sourceMappingURL");
    await expect(loadApp({ sourcemap: "none" })).resolves.not.toContain("sourceMappingURL");
  });
});
