#!/usr/bin/env node
// Usage: release.ts next-version | set-version <MAJOR.MINOR.PATCH> | publish-order | changelog <from> <to> | coverage <file>
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FIELD = "\u001F";
const RECORD = "\u001E";
const TAG_PATTERN = /^v(\d+)\.(\d+)\.(\d+)$/u;
const RELEASE_SUBJECT = /^chore\(release\): /u;
const CONVENTIONAL = /^(?<type>[A-Za-z]+)(?:\([^)]*\))?(?<breaking>!)?:\s+(?<description>.+)$/u;
const REPOSITORY_ROOT = join(import.meta.dirname, "../..");
const INTERNAL_SCOPE = "@i18n-works/";
const UMBRELLA_NAME = "i18n-works";
type Bump = "major" | "minor" | "none" | "patch";

interface RawCommit {
  body: string;
  sha: string;
  subject: string;
}
interface ParsedCommit {
  breaking: boolean;
  description: string;
  sha: string;
  type: string;
}
interface Section {
  include: (commit: ParsedCommit) => boolean;
  title: string;
}
interface CoverageMetric {
  covered: number;
  pct: number;
  total: number;
}
interface CoverageSummary {
  total: Record<"branches" | "functions" | "lines" | "statements", CoverageMetric>;
}
interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  name?: string;
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Partial<Record<string, { optional?: boolean }>>;
  private?: boolean;
  repository?: { directory?: string; type: string; url: string };
  version?: string;
}
interface WorkspacePackage {
  dir: string;
  file: string;
  manifest: PackageJson;
  name: string;
}

const BUMP_RANK: Record<Bump, number> = { major: 3, minor: 2, none: 0, patch: 1 };
const git = (...args: string[]): string => execFileSync("git", args, { encoding: "utf8" }).trim();
const isInternal = (name: string): boolean => name === UMBRELLA_NAME || name.startsWith(INTERNAL_SCOPE);

function fail(message: string): never {
  console.error(`::error::${message}`);
  process.exit(1);
}

function bumpFor(commit: ParsedCommit): Bump {
  if (commit.breaking) return "major";
  if (commit.type === "feat") return "minor";
  if (["fix", "perf"].includes(commit.type)) return "patch";
  return "none";
}

function commitLink(sha: string): string {
  const repository = process.env["GITHUB_REPOSITORY"] ?? "";
  return repository ? `[${sha.slice(0, 7)}](https://github.com/${repository}/commit/${sha})` : sha.slice(0, 7);
}

function commitsBetween(range: string): RawCommit[] {
  const output = git("log", `--format=%H${FIELD}%s${FIELD}%b${RECORD}`, range);
  return output
    .split(RECORD)
    .map((record) => record.trim())
    .filter(Boolean)
    .map((record) => {
      const [sha, subject, body = ""] = record.split(FIELD);
      return { body, sha, subject };
    });
}

function parseCommit({ body, sha, subject }: RawCommit): ParsedCommit {
  const match = CONVENTIONAL.exec(subject);
  const groups: Record<string, string | undefined> = match?.groups ?? {};
  const { breaking: breakingMark, description, type } = groups;
  return {
    breaking: Boolean(breakingMark) || /^BREAKING[ -]CHANGE:/mu.test(body),
    description: description ?? subject,
    sha,
    type: type?.toLowerCase() ?? "other",
  };
}

function changelogCommand(from: string, to: string): void {
  const commits = commitsBetween(`${from}..${to}`)
    .filter((commit) => !RELEASE_SUBJECT.test(commit.subject))
    .map(parseCommit);
  const sections: Section[] = [
    { include: (c) => c.breaking, title: "⚠ BREAKING CHANGES" },
    { include: (c) => !c.breaking && c.type === "feat", title: "Features" },
    { include: (c) => !c.breaking && c.type === "fix", title: "Bug Fixes" },
    { include: (c) => !c.breaking && c.type === "perf", title: "Performance Improvements" },
    { include: (c) => !c.breaking && !["feat", "fix", "perf"].includes(c.type), title: "Other Changes" },
  ];
  const lines = [`## ${to}`, ""];
  for (const section of sections) {
    const items = commits.filter(section.include);
    if (items.length === 0) continue;
    lines.push(
      `### ${section.title}`,
      "",
      ...items.map((item) => `- ${item.description} (${commitLink(item.sha)})`),
      "",
    );
  }
  if (commits.length === 0) lines.push("No notable changes.", "");
  const repository = process.env["GITHUB_REPOSITORY"] ?? "";
  if (repository) lines.push(`**Full Changelog**: https://github.com/${repository}/compare/${from}...${to}`, "");
  console.log(lines.join("\n"));
}

function coverageCommand(file: string): void {
  const { total } = JSON.parse(readFileSync(file, "utf8")) as CoverageSummary;
  const metrics: [string, CoverageMetric][] = [
    ["Statements", total.statements],
    ["Branches", total.branches],
    ["Functions", total.functions],
    ["Lines", total.lines],
  ];
  const lines = [
    "## Test coverage",
    "",
    "Measured on `packages/*/src/**` (V8) for the commit in this release.",
    "",
    "| Metric | Coverage | Covered / Total |",
    "|---|---|---|",
    ...metrics.map(([name, metric]) => `| ${name} | ${metric.pct}% | ${metric.covered} / ${metric.total} |`),
    "",
  ];
  console.log(lines.join("\n"));
}

function latestReleaseTag(): null | string {
  try {
    return git("describe", "--tags", "--abbrev=0", "--match", "v[0-9]*.[0-9]*.[0-9]*", "HEAD");
  } catch {
    return null;
  }
}

function nextVersion(tag: string, bump: Bump): string {
  const match = TAG_PATTERN.exec(tag);
  if (!match) fail(`Latest release tag "${tag}" is not a plain semver tag (vMAJOR.MINOR.PATCH).`);
  const [major, minor, patch] = match.slice(1).map(Number);
  if (bump === "major") return `${major + 1}.0.0`;
  if (bump === "minor") return `${major}.${minor + 1}.0`;
  if (bump === "patch") return `${major}.${minor}.${patch + 1}`;
  return `${major}.${minor}.${patch}`;
}

function nextVersionCommand(): void {
  const previousTag = latestReleaseTag();
  if (previousTag === null) {
    fail("No vMAJOR.MINOR.PATCH tag found. Create a baseline tag (e.g. `git tag v0.6.0 <commit>`) and push it.");
  }
  const bump = commitsBetween(`${previousTag}..HEAD`)
    .map(parseCommit)
    .map(bumpFor)
    .reduce<Bump>((highest, current) => (BUMP_RANK[current] > BUMP_RANK[highest] ? current : highest), "none");
  const version = bump === "none" ? "" : nextVersion(previousTag, bump);
  console.log(`previous_tag=${previousTag}\nbump=${bump}\nversion=${version}\ntag=${version ? `v${version}` : ""}`);
}

function readPublishablePackages(): WorkspacePackage[] {
  const packagesDir = join(REPOSITORY_ROOT, "packages");
  const packages: WorkspacePackage[] = [];
  const entries = readdirSync(packagesDir, { withFileTypes: true }).toSorted((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const file = join(packagesDir, entry.name, "package.json");
    let raw: string;
    try {
      raw = readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const manifest = JSON.parse(raw) as PackageJson;
    if (manifest.private === true || manifest.name === undefined) continue;
    packages.push({ dir: `packages/${entry.name}`, file, manifest, name: manifest.name });
  }
  return packages;
}

function pinInternalDependencies(manifest: PackageJson, version: string, workspaceRoot = false): void {
  for (const dependencies of [manifest.dependencies ?? {}, manifest.peerDependencies ?? {}]) {
    for (const name of Object.keys(dependencies)) {
      if (isInternal(name)) dependencies[name] = `^${version}`;
    }
  }
  const devDeps = manifest.devDependencies;
  if (devDeps === undefined) return;
  for (const name of Object.keys(devDeps)) {
    if (isInternal(name)) devDeps[name] = workspaceRoot ? "workspace:*" : version;
  }
}

function setVersionCommand(version: string): void {
  if (!/^\d+\.\d+\.\d+$/u.test(version)) fail(`"${version}" is not a plain semver version (MAJOR.MINOR.PATCH).`);
  const rootFile = join(REPOSITORY_ROOT, "package.json");
  const rootManifest = JSON.parse(readFileSync(rootFile, "utf8")) as PackageJson;
  if (rootManifest.private !== true) rootManifest.version = version;
  pinInternalDependencies(rootManifest, version, true);
  writeFileSync(rootFile, `${JSON.stringify(rootManifest, null, 2)}\n`);

  for (const pkg of readPublishablePackages()) {
    pkg.manifest.version = version;
    // Preserve bun fmt's sortPackageJson key order (type, url, directory) without triggering sort-objects.
    pkg.manifest.repository = Object.fromEntries([
      ["type", "git"],
      ["url", "git+https://github.com/rand0mC0d3r/i18n-works.git"],
      ["directory", pkg.dir],
    ]) as NonNullable<PackageJson["repository"]>;
    pinInternalDependencies(pkg.manifest, version);
    writeFileSync(pkg.file, `${JSON.stringify(pkg.manifest, null, 2)}\n`);
  }
}

function internalRuntimeDeps(manifest: PackageJson, known: Set<string>): string[] {
  const deps = new Set<string>();
  for (const name of Object.keys(manifest.dependencies ?? {})) if (known.has(name)) deps.add(name);
  for (const name of Object.keys(manifest.peerDependencies ?? {})) {
    if (known.has(name) && manifest.peerDependenciesMeta?.[name]?.optional !== true) deps.add(name);
  }
  return [...deps];
}

function publishOrderCommand(): void {
  const packages = readPublishablePackages();
  const byName = new Map(packages.map((pkg) => [pkg.name, pkg]));
  const known = new Set(byName.keys());
  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  for (const pkg of packages) {
    const deps = internalRuntimeDeps(pkg.manifest, known);
    inDegree.set(pkg.name, deps.length);
    for (const dep of deps) {
      const list = dependents.get(dep) ?? [];
      list.push(pkg.name);
      dependents.set(dep, list);
    }
  }
  const ready = packages.filter((pkg) => (inDegree.get(pkg.name) ?? 0) === 0).map((pkg) => pkg.name);
  const ordered: WorkspacePackage[] = [];
  while (ready.length > 0) {
    ready.sort((a, b) => (byName.get(a)?.dir ?? a).localeCompare(byName.get(b)?.dir ?? b));
    const current = ready.shift();
    if (current === undefined) break;
    const pkg = byName.get(current);
    if (pkg === undefined) continue;
    ordered.push(pkg);
    for (const dependent of dependents.get(current) ?? []) {
      const nextDegree = (inDegree.get(dependent) ?? 1) - 1;
      inDegree.set(dependent, nextDegree);
      if (nextDegree === 0) ready.push(dependent);
    }
  }
  if (ordered.length !== packages.length) {
    const cyclic = packages.filter((pkg) => (inDegree.get(pkg.name) ?? 0) > 0).map((pkg) => pkg.name);
    fail(`Circular workspace dependencies detected: ${cyclic.join(", ")}`);
  }
  for (const pkg of ordered) console.log(pkg.dir);
}

/* eslint-disable bun/no-side-effects-on-import -- script entry point: the switch dispatches the requested command */
const [command, ...args] = process.argv.slice(2);

switch (command) {
  case "changelog":
    if (args.length !== 2) fail("Usage: release.ts changelog <from-ref> <to-ref>");
    changelogCommand(args[0], args[1]);
    break;
  case "coverage":
    if (args.length !== 1) fail("Usage: release.ts coverage <coverage-summary.json>");
    coverageCommand(args[0]);
    break;
  case "next-version":
    nextVersionCommand();
    break;
  case "publish-order":
    publishOrderCommand();
    break;
  case "set-version":
    if (args.length !== 1) fail("Usage: release.ts set-version <MAJOR.MINOR.PATCH>");
    setVersionCommand(args[0]);
    break;
  default:
    fail(
      "Usage: release.ts next-version | set-version <version> | publish-order | changelog <from> <to> | coverage <file>",
    );
}
