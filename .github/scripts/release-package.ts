import { readFileSync } from "node:fs";

// Usage: node .github/scripts/release-package.ts <npm-pack-report.json> <package.json>
// Prints Markdown package size, distribution, and dependency tables.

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
interface PackageManifest {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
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

function locationOf(path: string): string {
  const parts = path.split("/");
  if (parts.length > 2) return `${parts[0]}/${parts[1]}/`;
  if (parts.length === 2) return `${parts[0]}/`;
  return "./";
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

export function packageCommand(packFile: string, packageFile: string): void {
  const [pack] = JSON.parse(readFileSync(packFile, "utf8")) as PackEntry[];
  const pkg = JSON.parse(readFileSync(packageFile, "utf8")) as PackageManifest;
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

/* eslint-disable bun/no-side-effects-on-import -- script entry point: runs the report for the given files */
const [packFile, packageFile] = process.argv.slice(2);
if (!packFile || !packageFile) {
  throw new Error("Usage: release-package.ts <npm-pack-report.json> <package.json>");
}
packageCommand(packFile, packageFile);
