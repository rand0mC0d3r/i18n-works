#!/usr/bin/env node
// Usage:
//   Node .github/scripts/release.ts next-version
//     Prints key=value lines (previous_tag, bump, version, tag) for $GITHUB_OUTPUT.
//   Node .github/scripts/release.ts changelog <from-ref> <to-ref>
//     Prints Markdown release notes for the commits in <from-ref>..<to-ref>.
//   Node .github/scripts/release.ts coverage <coverage-summary.json>
//     Prints a Markdown coverage table from a Vitest json-summary report.
//   Node .github/scripts/release.ts package <npm-pack-report.json> <package.json>
//     Prints Markdown package size, distribution, and dependency tables.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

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
interface PackFile {
  path: string;
  size: number;
}
interface PackEntry {
  entryCount: number;
  files: PackFile[];
  size: number;
  unpackedSize: number;
}
interface PackageJson {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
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
    "Measured on `src/**` (V8) for the commit in this release.",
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

const table = (headers: string[], rows: string[][]): string[] => [
  `| ${headers.join(" | ")} |`,
  `|${headers.map(() => "---").join("|")}|`,
  ...rows.map((row) => `| ${row.join(" | ")} |`),
];

function dependencySection(heading: string, dependencies: Record<string, string> | undefined): string[] {
  const rows = Object.entries(dependencies ?? {}).map(([name, range]) => [`\`${name}\``, `\`${range}\``]);
  return [`### ${heading}`, "", ...(rows.length > 0 ? table(["Package", "Range"], rows) : ["None."]), ""];
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KiB`;
}

function latestReleaseTag(): null | string {
  try {
    return git("describe", "--tags", "--abbrev=0", "--match", "v[0-9]*.[0-9]*.[0-9]*", "HEAD");
  } catch {
    return null;
  }
}

function locationOf(path: string): string {
  const parts = path.split("/");
  if (parts.length > 2) return `${parts[0]}/${parts[1]}/`;
  if (parts.length === 2) return `${parts[0]}/`;
  return "./";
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

function tally(files: PackFile[], keyOf: (path: string) => string): [string, { bytes: number; files: number }][] {
  const totals = new Map<string, { bytes: number; files: number }>();
  for (const file of files) {
    const key = keyOf(file.path);
    const entry = totals.get(key) ?? { bytes: 0, files: 0 };
    entry.files += 1;
    entry.bytes += file.size;
    totals.set(key, entry);
  }
  return [...totals.entries()].toSorted((a, b) => b[1].bytes - a[1].bytes);
}

function typeOf(path: string): string {
  if (path.endsWith(".d.ts")) return "Declarations (.d.ts)";
  if (path.endsWith(".js")) return "JavaScript (.js)";
  return "Other";
}

function packageCommand(packFile: string, packageFile: string): void {
  const [pack] = JSON.parse(readFileSync(packFile, "utf8")) as PackEntry[];
  const pkg = JSON.parse(readFileSync(packageFile, "utf8")) as PackageJson;
  const lines = [
    "## Package",
    "",
    ...table(
      ["Metric", "Value"],
      [
        ["Tarball size (compressed)", formatBytes(pack.size)],
        ["Unpacked size", formatBytes(pack.unpackedSize)],
        ["Files", String(pack.entryCount)],
      ],
    ),
    "",
    "### Distribution by location",
    "",
    ...table(
      ["Location", "Files", "Unpacked size"],
      tally(pack.files, locationOf).map(([key, v]) => [`\`${key}\``, String(v.files), formatBytes(v.bytes)]),
    ),
    "",
    "### Distribution by type",
    "",
    ...table(
      ["Type", "Files", "Unpacked size"],
      tally(pack.files, typeOf).map(([key, v]) => [key, String(v.files), formatBytes(v.bytes)]),
    ),
    "",
    "## Dependencies",
    "",
    "Dependencies are not bundled into `dist/`. Consumers install these alongside the package.",
    "",
    ...dependencySection("Runtime dependencies", pkg.dependencies),
    ...dependencySection("Peer dependencies", pkg.peerDependencies),
  ];

  console.log(lines.join("\n"));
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
  case "package":
    if (args.length !== 2) fail("Usage: release.ts package <npm-pack-report.json> <package.json>");
    packageCommand(args[0], args[1]);
    break;
  default:
    fail("Usage: release.ts next-version | changelog <from> <to> | coverage <file> | package <pack> <package.json>");
}
