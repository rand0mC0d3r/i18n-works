import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  createEsbuildConfigLoader,
  createProjectConfigLoader,
  createRollupConfigLoader,
  createViteConfigLoader,
  loadProjectConfig,
} from "../src/config-loaders.js";
import type { ConfigModuleImporter, ConfigPackageResolver } from "../src/config-loaders.js";

const ENV = { command: "build", mode: "production" } as const;
const CONFIG_CONTENT = `export default { locales: ["en", "de"], sourceLocale: "en" };\n`;

function moduleNotFoundError(code: string): Error {
  return Object.assign(new Error(`Cannot find package (${code})`), { code });
}

function resolveMessageError(): Error {
  const error = new Error("Cannot resolve package");
  error.name = "ResolveMessage";
  return error;
}

const missingResolver: ConfigPackageResolver = () => undefined;

describe("config loaders", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "i18n-works-loaders-"));
    await writeFile(path.join(root, "i18n-works.config.js"), CONFIG_CONTENT);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(root, { force: true, recursive: true });
  });

  it("loads project config with Vite when available and falls back to native loader when Vite is absent", async () => {
    await expect(loadProjectConfig(root, ENV)).resolves.toStrictEqual({ locales: ["en", "de"], sourceLocale: "en" });

    const missingVite: ConfigModuleImporter = () => Promise.reject(moduleNotFoundError("ERR_MODULE_NOT_FOUND"));
    const fallbackLoader = createProjectConfigLoader(missingVite, missingResolver);
    await expect(fallbackLoader(root, ENV)).resolves.toStrictEqual({ locales: ["en", "de"], sourceLocale: "en" });

    const bunMissingVite: ConfigModuleImporter = () => Promise.reject(resolveMessageError());
    const bunFallbackLoader = createProjectConfigLoader(bunMissingVite, missingResolver);
    await expect(bunFallbackLoader(root, ENV)).resolves.toStrictEqual({ locales: ["en", "de"], sourceLocale: "en" });
  });

  it("throws actionable install hints when a bundler package is missing", async () => {
    const missing: ConfigModuleImporter = () => Promise.reject(moduleNotFoundError("MODULE_NOT_FOUND"));
    await expect(createViteConfigLoader(missing, missingResolver)(root, ENV)).rejects.toThrow(/requires "vite"/u);
    await expect(createEsbuildConfigLoader(missing, missingResolver)(root, ENV)).rejects.toThrow(/requires "esbuild"/u);
    await expect(createRollupConfigLoader(missing, missingResolver)(root, ENV)).rejects.toThrow(/requires "rollup"/u);
  });

  it("rethrows unexpected errors from package resolution or dynamic import", async () => {
    const boomImporter: ConfigModuleImporter = () => Promise.reject(new Error("boom-import"));
    await expect(createProjectConfigLoader(boomImporter, missingResolver)(root, ENV)).rejects.toThrow(/boom-import/u);

    const nonObjectReject: ConfigModuleImporter = () => Promise.reject(new Error("unexpected-load"));
    await expect(createViteConfigLoader(nonObjectReject, missingResolver)(root, ENV)).rejects.toThrow(
      /unexpected-load/u,
    );

    const throwingResolver: ConfigPackageResolver = () => {
      throw new Error("boom-resolve");
    };
    await expect(createProjectConfigLoader(undefined, throwingResolver)(root, ENV)).rejects.toThrow(/boom-resolve/u);

    const notFoundInResolver = createViteConfigLoader(
      () => Promise.reject(moduleNotFoundError("ERR_MODULE_NOT_FOUND")),
      undefined,
    );
    await expect(notFoundInResolver(root, ENV)).rejects.toThrow(/requires "vite"/u);
  });
});
