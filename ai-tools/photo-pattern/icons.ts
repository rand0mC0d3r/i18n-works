export type IconName =
  | "box"
  | "check"
  | "cloud"
  | "code"
  | "cpu"
  | "file"
  | "globe"
  | "key"
  | "languages"
  | "layers"
  | "refresh"
  | "settings"
  | "shield"
  | "sparkles"
  | "terminal";

export const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none" role="img" aria-label="i18n-works logo">
  <defs>
    <linearGradient id="iw-bg" x1="10" y1="8" x2="86" y2="88" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#1c2a3f" />
      <stop offset="100%" stop-color="#121924" />
    </linearGradient>
    <linearGradient id="iw-rim" x1="8" y1="8" x2="88" y2="88" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#76a8dc" />
      <stop offset="100%" stop-color="#b29be4" />
    </linearGradient>
    <linearGradient id="iw-paren" x1="42" y1="28" x2="78" y2="68" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#7fb4e8" />
      <stop offset="100%" stop-color="#a58fd8" />
    </linearGradient>
    <linearGradient id="iw-star" x1="48" y1="34" x2="72" y2="62" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="55%" stop-color="#d8cbf8" />
      <stop offset="100%" stop-color="#8ec5f8" />
    </linearGradient>
    <radialGradient id="iw-glow" cx="59.5" cy="48" r="22" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#a58fd8" stop-opacity="0.34" />
      <stop offset="100%" stop-color="#a58fd8" stop-opacity="0" />
    </radialGradient>
  </defs>
  <rect x="6" y="6" width="84" height="84" rx="22" fill="url(#iw-bg)" stroke="url(#iw-rim)" stroke-width="2.6" />
  <circle cx="59.5" cy="48" r="22" fill="url(#iw-glow)" />
  <path d="M24 29 V57.5 C24 63.2 27.3 66 32.5 66 H34.5" stroke="#eef3f9" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
  <path d="M18 40 H32.5" stroke="#eef3f9" stroke-width="5.6" stroke-linecap="round" />
  <path d="M46 31.5 C40 40 40 56 46 64.5" stroke="url(#iw-paren)" stroke-width="5.2" stroke-linecap="round" />
  <path d="M73 31.5 C79 40 79 56 73 64.5" stroke="url(#iw-paren)" stroke-width="5.2" stroke-linecap="round" />
  <path d="M59.5 36.5 Q61.4 46.1 71 48 Q61.4 49.9 59.5 59.5 Q57.6 49.9 48 48 Q57.6 46.1 59.5 36.5 Z" fill="url(#iw-star)" />
  <path d="M67.5 32 Q68.2 34.8 71 35.5 Q68.2 36.2 67.5 39 Q66.8 36.2 64 35.5 Q66.8 34.8 67.5 32 Z" fill="#d3c6f2" />
</svg>`;

const ICON_PATHS: Record<IconName, string> = {
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
  globe:
    '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  key: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
  languages:
    '<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>',
  layers:
    '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  refresh:
    '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  settings:
    '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  shield:
    '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  sparkles:
    '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/>',
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
};

/** Returns a crisp 20x20 inline SVG icon for card headers. */
export function renderIcon(name: IconName): string {
  const paths = ICON_PATHS[name];
  return `<svg class="card-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

/** Returns a horizontal connector arrow SVG between pipeline steps. */
export function renderArrow(): string {
  return `<svg class="step-arrow" viewBox="0 0 28 20" fill="none" aria-hidden="true"><path d="M2 10H24M24 10L18 4.5M24 10L18 15.5" stroke="#6f97c4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
