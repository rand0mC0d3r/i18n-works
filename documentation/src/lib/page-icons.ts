import type { StarlightIcon } from "@astrojs/starlight/types";

export const PAGE_ICON_NAMES = [
  "analog",
  "astro",
  "bun",
  "esbuild",
  "next",
  "parcel",
  "preact",
  "react",
  "react-router",
  "rollup",
  "rspack",
  "solid",
  "svelte",
  "tanstack-start",
  "turbopack",
  "typescript",
  "vite",
  "vue",
  "web-components",
  "webpack",
  "wordpress",
] as const;

export type PageIconName = (typeof PAGE_ICON_NAMES)[number];

export const DOC_STARLIGHT_ICON_NAMES = [
  "analytics",
  "approve-check",
  "approve-check-circle",
  "clock",
  "cloud-download",
  "code-branch",
  "database",
  "document",
  "download",
  "heart",
  "information",
  "laptop",
  "list-format",
  "magnifier",
  "notes",
  "npm",
  "open-book",
  "padlock",
  "pen",
  "pencil",
  "puzzle",
  "random",
  "rocket",
  "server",
  "setting",
  "star",
  "translate",
  "up-arrow",
  "warning",
  "window",
] as const satisfies readonly StarlightIcon[];

export type DocStarlightIconName = (typeof DOC_STARLIGHT_ICON_NAMES)[number];

export const DOC_ICON_NAMES = [...PAGE_ICON_NAMES, ...DOC_STARLIGHT_ICON_NAMES] as const;

export type DocIconName = (typeof DOC_ICON_NAMES)[number];

export interface IconColorPair {
  darkColor: string;
  lightColor: string;
}

export interface StarlightPageIconDefinition extends IconColorPair {
  starlight: StarlightIcon;
  svg?: never;
}

export interface CustomPageIconDefinition extends IconColorPair {
  starlight?: never;
  /** Raw SVG child elements rendered inside a 24x24 viewBox with fill="currentColor". */
  svg: string;
}

export type PageIconDefinition = StarlightPageIconDefinition | CustomPageIconDefinition;

export type SectionKey =
  | "api"
  | "configuration"
  | "contributing"
  | "getting-started"
  | "guides"
  | "how-it-works"
  | "maintenance"
  | "providers"
  | "reference";

export const SECTION_PALETTES: Record<SectionKey, IconColorPair> = {
  api: { darkColor: "#5eb5f7", lightColor: "#1d6fa5" },
  configuration: { darkColor: "#d4a05c", lightColor: "#b87c2a" },
  contributing: { darkColor: "#c48fb8", lightColor: "#8c4b7d" },
  "getting-started": { darkColor: "#6a9bd1", lightColor: "#2f6096" },
  guides: { darkColor: "#69b88c", lightColor: "#2f855a" },
  "how-it-works": { darkColor: "#a58fd8", lightColor: "#6b52a3" },
  maintenance: { darkColor: "#d47a88", lightColor: "#b54556" },
  providers: { darkColor: "#4fb3bf", lightColor: "#1f7a85" },
  reference: { darkColor: "#8fa8c8", lightColor: "#4a6484" },
};

export const SIDEBAR_GROUP_ICONS: Record<string, StarlightPageIconDefinition> = {
  "API examples": { ...SECTION_PALETTES.api, starlight: "laptop" },
  "CMS integrations": { ...SECTION_PALETTES["getting-started"], starlight: "server" },
  Configuration: { ...SECTION_PALETTES.configuration, starlight: "setting" },
  Contributing: { ...SECTION_PALETTES.contributing, starlight: "heart" },
  "Getting started": { ...SECTION_PALETTES["getting-started"], starlight: "rocket" },
  Guides: { ...SECTION_PALETTES.guides, starlight: "open-book" },
  "How it works": { ...SECTION_PALETTES["how-it-works"], starlight: "code-branch" },
  "i18n-works/runtime": { ...SECTION_PALETTES.api, starlight: "puzzle" },
  "Install by bundler": { ...SECTION_PALETTES["getting-started"], starlight: "puzzle" },
  "Install by framework": { ...SECTION_PALETTES["getting-started"], starlight: "window" },
  Maintenance: { ...SECTION_PALETTES.maintenance, starlight: "database" },
  Providers: { ...SECTION_PALETTES.providers, starlight: "server" },
  Reference: { ...SECTION_PALETTES.reference, starlight: "document" },
  "virtual:i18n-works": { ...SECTION_PALETTES.api, starlight: "translate" },
};

const ROOT_PAGE_SECTIONS: Record<string, SectionKey> = {
  debugging: "maintenance",
  reliability: "reference",
  upgrading: "reference",
};

export const PAGE_ICONS: Record<PageIconName, PageIconDefinition> = {
  analog: {
    darkColor: "#ff5c77",
    lightColor: "#dd0031",
    svg: '<path d="M12 2.2 2.4 20.6h4.1l1.9-3.9h7.2l1.9 3.9h4.1L12 2.2Zm0 7.1 2.2 4.6H9.8L12 9.3Z"/>',
  },
  astro: {
    darkColor: "#ff7a33",
    lightColor: "#d9480f",
    starlight: "astro",
  },
  bun: {
    darkColor: "#f3d5a5",
    lightColor: "#a66d26",
    starlight: "bun",
  },
  esbuild: {
    darkColor: "#ffcf33",
    lightColor: "#b88200",
    svg: '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22Zm-4.95 5.45 5.55 5.55-5.55 5.55-1.7-1.7L9.2 12 5.35 8.15l1.7-1.7Zm5.75 0L18.35 12l-5.55 5.55-1.7-1.7L14.95 12l-3.85-3.85 1.7-1.7Z"/>',
  },
  next: {
    darkColor: "#e4ecf5",
    lightColor: "#141d2b",
    svg: '<path fill-rule="evenodd" clip-rule="evenodd" d="M12 1a11 11 0 1 0 5.998 20.221L9.3 9.95V16.6H7.7V7.4h1.6l9.941 12.881A11 11 0 0 0 12 1Zm2.7 6.4h1.6v6.95l-1.6-2.07V7.4Z"/>',
  },
  parcel: {
    darkColor: "#e8b474",
    lightColor: "#a86724",
    svg: '<path d="M12 2 2.5 6.8v10.4L12 22l9.5-4.8V6.8L12 2Zm0 2.15 6.95 3.5-2.6 1.32L9.4 5.47 12 4.15ZM7.4 6.5l6.95 3.5-2.35 1.18L5.05 7.68 7.4 6.5ZM4.3 9.4l6.8 3.42v6.7L4.3 16.1V9.4Zm15.4 0v6.7l-6.8 3.42v-6.7l6.8-3.42Z"/>',
  },
  preact: {
    darkColor: "#a78bfa",
    lightColor: "#673ab8",
    svg: '<polygon points="12,1.5 21.1,6.75 21.1,17.25 12,22.5 2.9,17.25 2.9,6.75" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><ellipse cx="12" cy="12" rx="7.1" ry="2.55" transform="rotate(52.5 12 12)" fill="none" stroke="currentColor" stroke-width="1.45"/><ellipse cx="12" cy="12" rx="7.1" ry="2.55" transform="rotate(-52.5 12 12)" fill="none" stroke="currentColor" stroke-width="1.45"/><circle cx="12" cy="12" r="1.7"/>',
  },
  react: {
    darkColor: "#61dafb",
    lightColor: "#0e89a8",
    starlight: "seti:react",
  },
  "react-router": {
    darkColor: "#f4626e",
    lightColor: "#d62939",
    svg: '<g transform="translate(0.97 5.38) scale(0.07604)"><path d="M231.527 86.9999C231.527 94.9642 228.297 102.173 223.067 107.387C217.837 112.606 210.614 115.835 202.634 115.835C194.654 115.835 187.43 119.059 182.206 124.278C176.977 129.498 173.741 136.707 173.741 144.671C173.741 152.635 170.51 159.844 165.281 165.058C160.051 170.277 152.828 173.507 144.847 173.507C136.867 173.507 129.644 170.277 124.42 165.058C119.19 159.844 115.954 152.635 115.954 144.671C115.954 136.707 119.19 129.498 124.42 124.278C129.644 119.059 136.867 115.835 144.847 115.835C152.828 115.835 160.051 112.606 165.281 107.387C170.51 102.173 173.741 94.9642 173.741 86.9999C173.741 71.0711 160.808 58.1643 144.847 58.1643C136.867 58.1643 129.644 54.9347 124.42 49.7155C119.19 44.502 115.954 37.2931 115.954 29.3287C115.954 21.3643 119.19 14.1555 124.42 8.93622C129.644 3.71698 136.867 0.493164 144.847 0.493164C160.808 0.493164 173.741 13.4 173.741 29.3287C173.741 37.2931 176.977 44.502 182.206 49.7155C187.43 54.9347 194.654 58.1643 202.634 58.1643C218.594 58.1643 231.527 71.0711 231.527 86.9999Z"/><circle cx="87.061" cy="87" r="28.89" opacity="0.68"/><circle cx="29.274" cy="144.671" r="28.89" opacity="0.68"/><circle cx="260.42" cy="144.671" r="28.89" opacity="0.68"/></g>',
  },
  rollup: {
    darkColor: "#ff5c4d",
    lightColor: "#cf2e23",
    starlight: "seti:rollup",
  },
  rspack: {
    darkColor: "#f59e0b",
    lightColor: "#c26d06",
    svg: '<path d="M12.7 1.5c2.9 2.4 5.2 5.4 5.2 9.1 0 1.4-.3 2.7-.9 3.8l3.5 6.8a.6.6 0 0 1-.53.88h-4.4a.6.6 0 0 1-.54-.33l-2.63-5.35h-3.1V21.5a.6.6 0 0 1-.6.6H5.1a.6.6 0 0 1-.6-.6V7.7c0-3.5 2.7-6.2 6.3-6.2h1.9Zm-3.4 4.1v6.9h2.9c1.95 0 3.2-1.35 3.2-3.45 0-2.05-1.25-3.45-3.2-3.45H9.3Z"/>',
  },
  solid: {
    darkColor: "#6ca6eb",
    lightColor: "#2c568c",
    starlight: "solidjs",
  },
  svelte: {
    darkColor: "#ff5c38",
    lightColor: "#d43818",
    starlight: "seti:svelte",
  },
  "tanstack-start": {
    darkColor: "#34d399",
    lightColor: "#0e8a62",
    svg: '<circle cx="18.2" cy="5.6" r="2.2" opacity="0.85"/><path d="M10.7 9.4C8.4 7.7 5.2 7.8 3 9.7c2.4-.5 4.8.1 6.7 1.6-2 .5-3.8 1.9-4.7 3.8 1.8-1 3.9-1.4 5.9-1-.3 2.3-.9 4.5-1.8 6.4h3.2c.6-2.3 1-4.8 1-7.2 1.8-.3 3.7.2 5.2 1.4-.8-1.9-2.4-3.3-4.3-3.9 1.8-1 4-1.2 6-.5-1.9-1.9-4.8-2.4-7.2-1.2.4-2.1-.3-4.3-1.8-5.7-.2 2-.1 4.1.5 6Z"/><path d="M3.5 21.4c2.4-1.5 5.4-2.2 8.5-2.2s6.1.7 8.5 2.2a.75.75 0 0 1-.4 1.4H3.9a.75.75 0 0 1-.4-1.4Z"/>',
  },
  turbopack: {
    darkColor: "#f472b6",
    lightColor: "#c02678",
    svg: '<path d="M12 2a10 10 0 0 1 9.8 8h-3.1a7 7 0 0 0-6.7-5V2Z"/><path d="M21.8 14A10 10 0 0 1 12 22v-3a7 7 0 0 0 6.7-5h3.1Z" opacity="0.85"/><path d="M10 21.8A10 10 0 0 1 2 12h3a7 7 0 0 0 5 6.7v3.1Z" opacity="0.72"/><circle cx="12" cy="12" r="3.4"/>',
  },
  typescript: {
    darkColor: "#5da4f5",
    lightColor: "#2463b8",
    starlight: "seti:typescript",
  },
  vite: {
    darkColor: "#a78bfa",
    lightColor: "#6d3fe0",
    starlight: "seti:vite",
  },
  vue: {
    darkColor: "#42b883",
    lightColor: "#268259",
    starlight: "seti:vue",
  },
  "web-components": {
    darkColor: "#5eb5f7",
    lightColor: "#1d6fa5",
    svg: '<path d="M1.2 12 6 3.7h4L5.2 12 10 20.3H6L1.2 12Z"/><path d="M10.9 3.7h7.7l2.2 3.7h-7.7l-2.2-3.7Z" opacity="0.88"/><path d="M15.8 8.3h5.2l2.1 3.7-2.1 3.7h-5.2l-2.1-3.7 2.1-3.7Z"/><path d="M13.1 16.6h7.7l-2.2 3.7h-7.7l2.2-3.7Z" opacity="0.88"/>',
  },
  webpack: {
    darkColor: "#8dd6f9",
    lightColor: "#1b74b8",
    starlight: "seti:webpack",
  },
  wordpress: {
    darkColor: "#5eb5f7",
    lightColor: "#21759b",
    svg: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-8.5 10c0-1.2.25-2.35.7-3.4l3.85 10.55A8.5 8.5 0 0 1 3.5 12Zm8.5 8.5c-.83 0-1.64-.12-2.4-.35l2.55-7.4 2.61 7.16c.02.04.04.08.06.12-.88.3-1.83.47-2.82.47Zm1.17-12.5c.51-.03.97-.08.97-.08.46-.05.4-.72-.05-.7 0 0-1.38.11-2.27.11-.84 0-2.25-.11-2.25-.11-.46-.03-.51.67-.05.7 0 0 .43.05.89.08l1.33 3.64-1.87 5.6L7.66 8c.51-.03.97-.08.97-.08.46-.05.4-.72-.05-.7 0 0-1.38.11-2.27.11-.16 0-.35 0-.55-.01A8.5 8.5 0 0 1 18.08 6.4c-.06 0-.12-.01-.18-.01-.84 0-1.43.73-1.43 1.51 0 .7.4 1.3.84 2 .33.57.71 1.3.71 2.36 0 .73-.28 1.58-.65 2.76l-.86 2.86-3.34-9.88Zm3.19 11.4 2.62-7.56c.49-1.22.65-2.2.65-3.07 0-.32-.02-.61-.06-.88A8.46 8.46 0 0 1 20.5 12a8.5 8.5 0 0 1-4.14 7.4Z"/>',
  },
};

export function isPageIconName(value: string): value is PageIconName {
  return value in PAGE_ICONS;
}

export function resolveSectionKey(docId: string): SectionKey | undefined {
  const clean = docId.replace(/^\/|\/$/g, "").replace(/\.(?:md|mdx)$/, "");
  const rootSection = ROOT_PAGE_SECTIONS[clean];
  if (rootSection) return rootSection;
  const prefix = clean.split("/")[0];
  if (prefix && prefix in SECTION_PALETTES) {
    return prefix as SectionKey;
  }
  return undefined;
}

export function resolveDocIcon(icon: DocIconName, docId?: string): PageIconDefinition {
  if (isPageIconName(icon)) {
    return PAGE_ICONS[icon];
  }
  const section = docId ? resolveSectionKey(docId) : undefined;
  const colors = section ? SECTION_PALETTES[section] : SECTION_PALETTES["getting-started"];
  return {
    ...colors,
    starlight: icon,
  };
}
