import { readFile } from "node:fs/promises";
import { join } from "node:path";

export interface BenchmarkProject {
  comparison: "competitor" | "i18n-works";
  name: string;
  package: string;
  scope: "compiler" | "framework" | "runtime";
  status: "available" | "compare-only";
  version: null | string;
}

async function readInstalledVersion(root: string, packageName: string): Promise<null | string> {
  try {
    const parsed = JSON.parse(await readFile(join(root, "node_modules", packageName, "package.json"), "utf8")) as {
      version?: string;
    };
    return parsed.version ?? null;
  } catch {
    return null;
  }
}

const PROJECT_DEFINITIONS: Omit<BenchmarkProject, "version">[] = [
  {
    comparison: "i18n-works",
    name: "i18n-works",
    package: "i18n-works",
    scope: "compiler",
    status: "available",
  },
  {
    comparison: "competitor",
    name: "i18next",
    package: "i18next",
    scope: "runtime",
    status: "available",
  },
  {
    comparison: "competitor",
    name: "react-intl",
    package: "react-intl",
    scope: "framework",
    status: "available",
  },
  {
    comparison: "competitor",
    name: "vue-i18n",
    package: "vue-i18n",
    scope: "framework",
    status: "available",
  },
  {
    comparison: "competitor",
    name: "Lingui",
    package: "@lingui/core",
    scope: "compiler",
    status: "available",
  },
  {
    comparison: "competitor",
    name: "next-intl",
    package: "next-intl",
    scope: "framework",
    status: "compare-only",
  },
  {
    comparison: "competitor",
    name: "Paraglide JS",
    package: "@inlang/paraglide-js",
    scope: "compiler",
    status: "compare-only",
  },
];

export async function getBenchmarkProjects(root: string): Promise<BenchmarkProject[]> {
  return Promise.all(
    PROJECT_DEFINITIONS.map(async (definition) => ({
      comparison: definition.comparison,
      name: definition.name,
      package: definition.package,
      scope: definition.scope,
      status: definition.status,
      version: await readInstalledVersion(root, definition.package),
    })),
  );
}
