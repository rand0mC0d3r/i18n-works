#!/usr/bin/env node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/* eslint-disable bun/no-side-effects-on-import -- script entry point: compute and print the publish layers */

interface Manifest {
  dependencies?: Record<string, string>;
  name?: string;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
  private?: boolean;
}
interface WorkspacePackage {
  dir: string;
  manifest: Manifest;
  name: string;
}

const root = join(import.meta.dirname, "../..");
const packages: WorkspacePackage[] = readdirSync(join(root, "packages"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .flatMap((entry) => {
    const dir = `packages/${entry.name}`;
    try {
      const manifest = JSON.parse(readFileSync(join(root, dir, "package.json"), "utf8")) as Manifest;
      return manifest.private === true || manifest.name === undefined ? [] : [{ dir, manifest, name: manifest.name }];
    } catch {
      return [];
    }
  });
const byName = new Map(packages.map((pkg) => [pkg.name, pkg]));
const internal = (name: string): boolean => name === "i18n-works" || name.startsWith("@i18n-works/");
const dependencies = (pkg: WorkspacePackage): string[] => {
  const requiredPeers = Object.keys(pkg.manifest.peerDependencies ?? {}).filter(
    (name) => pkg.manifest.peerDependenciesMeta?.[name]?.optional !== true,
  );
  return [...new Set([...Object.keys(pkg.manifest.dependencies ?? {}), ...requiredPeers])].filter(
    (name) => internal(name) && byName.has(name),
  );
};
const pending = new Map(packages.map((pkg) => [pkg.name, dependencies(pkg).length]));
const dependents = new Map<string, string[]>();
for (const pkg of packages) {
  for (const dependency of dependencies(pkg)) {
    dependents.set(dependency, [...(dependents.get(dependency) ?? []), pkg.name]);
  }
}

let ready = packages.filter((pkg) => pending.get(pkg.name) === 0).map((pkg) => pkg.name);
let published = 0;
while (ready.length > 0) {
  ready.sort((a, b) => (byName.get(a)?.dir ?? a).localeCompare(byName.get(b)?.dir ?? b));
  console.log(ready.map((name) => byName.get(name)?.dir ?? name).join(" "));
  published += ready.length;
  const next: string[] = [];
  for (const name of ready) {
    for (const dependent of dependents.get(name) ?? []) {
      const count = (pending.get(dependent) ?? 1) - 1;
      pending.set(dependent, count);
      if (count === 0) next.push(dependent);
    }
  }
  ready = next;
}
if (published !== packages.length) {
  const cyclic = packages.filter((pkg) => (pending.get(pkg.name) ?? 0) > 0).map((pkg) => pkg.name);
  console.error(`::error::Circular workspace dependencies detected: ${cyclic.join(", ")}`);
  process.exitCode = 1;
}
