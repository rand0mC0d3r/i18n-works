import type { DiagramSpec } from "./template.js";

export interface InstallSpecInput {
  badge: string;
  buildCmd: string;
  configureCode: string;
  configureFile: string;
  configureFontSizePx?: number;
  filename: string;
  footer: string;
  installCmd: string;
  installFontSizePx?: number;
  outputRows?: readonly [string, string][];
  step3Title?: string;
  step4Title?: string;
  subtitle?: string;
  title: string;
  writeCode: string;
  writeFile: string;
  writeFontSizePx?: number;
}

export function makeInstallSpec(input: InstallSpecInput): DiagramSpec {
  const rows = input.outputRows ?? [
    ["EN", "Hello World"],
    ["DE", "Hallo Welt"],
  ];
  return {
    arrows: true,
    badge: input.badge,
    cards: [
      {
        blocks: [{ code: input.installCmd, fontSizePx: input.installFontSizePx ?? 12.5, kind: "code" }],
        icon: "terminal",
        subtitle: "Terminal",
        title: "1. Install",
      },
      {
        blocks: [{ code: input.configureCode, fontSizePx: input.configureFontSizePx ?? 12, kind: "code" }],
        icon: "gear",
        subtitle: input.configureFile,
        title: "2. Configure",
      },
      {
        blocks: [{ code: input.writeCode, fontSizePx: input.writeFontSizePx ?? 12, kind: "code" }],
        icon: "code",
        subtitle: input.writeFile,
        title: input.step3Title ?? "3. Write t()",
      },
      {
        blocks: [{ kind: "rows", rows: rows.map(([badge, label]) => ({ badge, label })) }],
        icon: "sparkle",
        subtitle: input.buildCmd,
        title: input.step4Title ?? "4. Build",
      },
    ],
    columns: 4,
    filename: `installation/${input.filename}`,
    footer: input.footer,
    subtitle: input.subtitle ?? '4 simple steps to your first translated "Hello World".',
    title: input.title,
  };
}
