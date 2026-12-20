import { toBcp47Locale } from "./i18n-locales.mjs";

const NATIVE_LABELS: Record<string, string> = {
  en: "English",
  fr: "Français",
  de: "Deutsch",
  nl: "Nederlands",
  pl: "Polski",
  cz: "Čeština",
  cn: "简体中文",
  br: "Português (BR)",
  hi: "हिन्दी",
  pt: "Português",
  id: "Bahasa Indonesia",
  ja: "日本語",
  ru: "Русский",
  es: "Español",
  ko: "한국어",
  vi: "Tiếng Việt",
  tr: "Türkçe",
  it: "Italiano",
  ar: "العربية",
  uk: "Українська",
};

export const FLAG_SVG: Record<string, string> = {
  en: `<rect width="24" height="16" fill="#012169"/><path d="M0 0l24 16M24 0L0 16" stroke="#fff" stroke-width="3"/><path d="M0 0l24 16M24 0L0 16" stroke="#c8102e" stroke-width="1.4"/><path d="M12 0v16M0 8h24" stroke="#fff" stroke-width="5"/><path d="M12 0v16M0 8h24" stroke="#c8102e" stroke-width="2.6"/>`,
  fr: `<rect width="8" height="16" fill="#002654"/><rect x="8" width="8" height="16" fill="#fff"/><rect x="16" width="8" height="16" fill="#ce1126"/>`,
  de: `<rect width="24" height="5.34" fill="#000"/><rect y="5.33" width="24" height="5.34" fill="#dd0000"/><rect y="10.67" width="24" height="5.34" fill="#ffce00"/>`,
  nl: `<rect width="24" height="5.34" fill="#ae1c28"/><rect y="5.33" width="24" height="5.34" fill="#fff"/><rect y="10.67" width="24" height="5.34" fill="#21468b"/>`,
  pl: `<rect width="24" height="8" fill="#fff"/><rect y="8" width="24" height="8" fill="#dc143c"/>`,
  cz: `<rect width="24" height="8" fill="#fff"/><rect y="8" width="24" height="8" fill="#d7141a"/><path d="M0 0l12 8-12 8z" fill="#11457e"/>`,
  cn: `<rect width="24" height="16" fill="#de2910"/><polygon points="5,2.2 5.7,4.3 7.9,4.3 6.1,5.6 6.8,7.7 5,6.4 3.2,7.7 3.9,5.6 2.1,4.3 4.3,4.3" fill="#ffde00"/><circle cx="9.8" cy="2.6" r="0.7" fill="#ffde00"/><circle cx="11.2" cy="4.4" r="0.7" fill="#ffde00"/><circle cx="11.2" cy="6.6" r="0.7" fill="#ffde00"/><circle cx="9.7" cy="8.2" r="0.7" fill="#ffde00"/>`,
  br: `<rect width="24" height="16" fill="#009c3b"/><polygon points="12,1.8 21.2,8 12,14.2 2.8,8" fill="#ffdf00"/><circle cx="12" cy="8" r="3.6" fill="#002776"/><path d="M8.6 7.4a6.2 6.2 0 0 1 6.8 1.4" fill="none" stroke="#fff" stroke-width="0.8"/>`,
  hi: `<rect width="24" height="5.34" fill="#ff9933"/><rect y="5.33" width="24" height="5.34" fill="#fff"/><rect y="10.67" width="24" height="5.34" fill="#138808"/><circle cx="12" cy="8" r="1.8" fill="none" stroke="#000080" stroke-width="0.7"/><circle cx="12" cy="8" r="0.45" fill="#000080"/>`,
  pt: `<rect width="9.6" height="16" fill="#006600"/><rect x="9.6" width="14.4" height="16" fill="#ff0000"/><circle cx="9.6" cy="8" r="2.8" fill="#ffcc00"/><circle cx="9.6" cy="8" r="1.6" fill="#fff" stroke="#d91023" stroke-width="0.6"/>`,
  id: `<rect width="24" height="8" fill="#ce1126"/><rect y="8" width="24" height="8" fill="#fff"/>`,
  ja: `<rect width="24" height="16" fill="#fff"/><circle cx="12" cy="8" r="4.4" fill="#bc002d"/>`,
  ru: `<rect width="24" height="5.34" fill="#fff"/><rect y="5.33" width="24" height="5.34" fill="#0039a6"/><rect y="10.67" width="24" height="5.34" fill="#d52b1e"/>`,
  es: `<rect width="24" height="4" fill="#aa151b"/><rect y="4" width="24" height="8" fill="#f1bf00"/><rect y="12" width="24" height="4" fill="#aa151b"/><rect x="5.4" y="6.2" width="2.2" height="3.6" rx="0.8" fill="#aa151b" stroke="#8a5a00" stroke-width="0.4"/>`,
  ko: `<rect width="24" height="16" fill="#fff"/><circle cx="12" cy="8" r="3.6" fill="#cd2e3a"/><path d="M8.4 8a3.6 3.6 0 0 0 7.2 0 1.8 1.8 0 0 1-3.6 0 1.8 1.8 0 0 0-3.6 0z" fill="#0047a0"/><path d="M4.2 3.2l2.2 1.6M3.4 4.3l2.2 1.6M19.8 3.2l-2.2 1.6M20.6 4.3l-2.2 1.6M4.2 12.8l2.2-1.6M3.4 11.7l-2.2-1.6M19.8 12.8l-2.2-1.6M20.6 11.7l-2.2-1.6" stroke="#111" stroke-width="0.8"/>`,
  vi: `<rect width="24" height="16" fill="#da251d"/><polygon points="12,3.4 13.2,7 17,7 13.9,9.2 15.1,12.8 12,10.6 8.9,12.8 10.1,9.2 7,7 10.8,7" fill="#ffff00"/>`,
  tr: `<rect width="24" height="16" fill="#e30a17"/><circle cx="9.6" cy="8" r="3.8" fill="#fff"/><circle cx="10.7" cy="8" r="3.05" fill="#e30a17"/><polygon points="15.2,6 15.7,7.5 17.3,7.5 16,8.4 16.5,9.9 15.2,9 13.9,9.9 14.4,8.4 13.1,7.5 14.7,7.5" fill="#fff"/>`,
  it: `<rect width="8" height="16" fill="#009246"/><rect x="8" width="8" height="16" fill="#fff"/><rect x="16" width="8" height="16" fill="#ce2b37"/>`,
  ar: `<rect width="24" height="16" fill="#006c35"/><path d="M5 5h14v1.4H5zm0 2.8h14v1.4H5zm0 2.8h14v1.4H5z" fill="#fff"/><path d="M7 4v8.4" stroke="#d21034" stroke-width="1.5"/>`,
  uk: `<rect width="24" height="8" fill="#0057b7"/><rect y="8" width="24" height="8" fill="#ffd700"/>`,
};

export function getLocaleLabel(code: string): string {
  if (NATIVE_LABELS[code]) return NATIVE_LABELS[code];
  const displayCode = toBcp47Locale(code);
  try {
    const display = new Intl.DisplayNames([displayCode], { type: "language" }).of(displayCode);
    if (display) return display.charAt(0).toUpperCase() + display.slice(1);
  } catch {
    // Fallback to uppercase code when Intl.DisplayNames rejects a subtag.
  }
  return code.toUpperCase();
}
