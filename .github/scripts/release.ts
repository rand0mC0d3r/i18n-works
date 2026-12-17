#!/usr/bin/env node
// Usage:
//   Node .github/scripts/release.ts next-version
//     Prints key=value lines (previous_tag, bump, version, tag) for $GITHUB_OUTPUT.
//   Node .github/scripts/release.ts set-version <MAJOR.MINOR.PATCH>
//     Sets the version of the root package and every packages/* manifest, and pins @i18n-works/* dependencies to it.
//   Node .github/scripts/release.ts changelog <from-ref> <to-ref>
//     Prints Markdown release notes for the commits in <from-ref>..<to-ref>.
//   Node .github/scripts/release.ts coverage <coverage-summary.json>
//     Prints a Markdown coverage table from a Vitest json-summary report.

import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FIELD = "\u001F";
const RECORD = "\u001E";
const TAG_PATTERN = /^v(\d+)\.(\d+)\.(\d+)$/u;
const RELEASE_SUBJECT = /^chore\(release\): /u;
const CONVENTIONAL = /^(?<type>[A-Za-z]+)(?:\([^)]*\))?(?<breaking>!)?:\s+(?<description>.+)$/u;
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
  peerDependencies?: Record<string, string>;
  repository?: { directory?: string; type: string; url: string };
  version?: string;
}

const BUMP_RANK: Record<Bump, number> = { major: 3, minor: 2, none: 0, patch: 1 };

const git = (...args: string[]): string => execFileSync("git", args, { encoding: "utf8" }).trim();

function fail(message: string): never {
  console.error(`::error::${message}`);
  process.exit(1);
}

function bumpFor(commit: ParsedCommit): Bump {
  if (commit.breaking) return "major";
  if (["feat", "fix", "perf"].includes(commit.type)) return "patch";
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
    lines.push(`### ${section.title}`, "");
    for (const item of items) {
      lines.push(`- ${item.description} (${commitLink(item.sha)})`);
    }
    lines.push("");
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
    "Measured on root entries and `packages/*/src/**` (V8) for the commit in this release.",
    "",
    "| Metric | Coverage | Covered / Total |",
    "|---|---|---|",
  ];
  for (const [name, metric] of metrics) {
    lines.push(`| ${name} | ${metric.pct}% | ${metric.covered} / ${metric.total} |`);
  }
  lines.push("");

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
  console.log(`previous_tag=${previousTag}`);
  console.log(`bump=${bump}`);
  console.log(`version=${version}`);
  console.log(`tag=${version ? `v${version}` : ""}`);
}

// Every package in the repo ships at the same version. Internal @i18n-works/* dependencies are pinned exactly to it.
const REPOSITORY_ROOT = join(import.meta.dirname, "../..");
const MANIFESTS = [
  join(REPOSITORY_ROOT, "package.json"),
  ...readdirSync(join(REPOSITORY_ROOT, "packages"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .toSorted((a, b) => a.name.localeCompare(b.name))
    .map((entry) => join(REPOSITORY_ROOT, "packages", entry.name, "package.json"))
    .filter((file) => {
      try {
        readFileSync(file);
        return true;
      } catch {
        return false;
      }
    }),
];
const INTERNAL_SCOPE = "@i18n-works/";

function setVersionCommand(version: string): void {
  if (!/^\d+\.\d+\.\d+$/u.test(version)) fail(`"${version}" is not a plain semver version (MAJOR.MINOR.PATCH).`);
  for (const file of MANIFESTS) {
    const manifest = JSON.parse(readFileSync(file, "utf8")) as PackageJson;
    manifest.version = version;
    if (file !== join(REPOSITORY_ROOT, "package.json")) {
      const directory = file
        .slice(join(REPOSITORY_ROOT, "packages").length + 1, -"/package.json".length)
        .replaceAll("\\", "/");
      manifest.repository = {
        directory: `packages/${directory}`,
        type: "git",
        url: "git+https://github.com/rand0mC0d3r/i18n-works.git",
      };
    }
    for (const dependencies of [
      manifest.dependencies ?? {},
      manifest.devDependencies ?? {},
      manifest.peerDependencies ?? {},
    ]) {
      for (const name of Object.keys(dependencies)) {
        if (name.startsWith(INTERNAL_SCOPE)) dependencies[name] = version;
      }
    }
    writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
  }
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
  case "set-version":
    if (args.length !== 1) fail("Usage: release.ts set-version <MAJOR.MINOR.PATCH>");
    setVersionCommand(args[0]);
    break;
  default:
    fail("Usage: release.ts next-version | set-version <version> | changelog <from> <to> | coverage <file>");
}
