import type { DiagramSpec } from "./template.js";

export const ROOT_SPECS_E: readonly DiagramSpec[] = [
  {
    arrows: true,
    badge: "Release",
    cards: [
      {
        blocks: [
          { code: "bun run typecheck\nbun run test:coverage\nbun run build", fontSizePx: 12.5, kind: "code" },
          { kind: "note", text: "Node 22.18, 24 & 26" },
        ],
        icon: "shield",
        subtitle: "Parallel CI validation",
        title: "1. Gate Checks",
      },
      {
        blocks: [
          {
            kind: "rows",
            rows: [
              { badge: "fix/perf", label: "Patch release" },
              { badge: "feat", label: "Minor release" },
              { badge: "BREAKING", label: "Major release" },
            ],
          },
        ],
        icon: "refresh",
        subtitle: "Conventional commits",
        title: "2. Version Bump",
      },
      {
        blocks: [
          {
            items: [
              "core · runtime · cms",
              "compiler · providers",
              "unplugin · cli · adapters",
              "i18n-works + provenance",
            ],
            kind: "lines",
          },
        ],
        icon: "box",
        subtitle: "Topological publish order",
        title: "3. npm Publish",
      },
      {
        blocks: [
          {
            items: [
              "Changelog since last tag",
              "V8 test coverage totals",
              "Tarball & unpacked size",
              "Runtime & peer deps",
            ],
            kind: "lines",
          },
        ],
        icon: "sparkle",
        subtitle: "Generated summary",
        title: "4. GH Release",
      },
    ],
    columns: 4,
    filename: "release-pipeline.svg",
    footer:
      "Run <code>bun run check:all</code> locally · <code>docs</code>, <code>chore</code>, and <code>test</code> commits never trigger a release",
    subtitle: "Every push to main verifies coverage, computes versions, and publishes all 14 packages.",
    title: "Checks & Automated Release",
  },
];
