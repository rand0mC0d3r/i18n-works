import type { CallCost } from "@i18n-works/core";

export type MessageTuple = readonly [
  id: string,
  en: string,
  es: string | undefined,
  de: string | undefined,
  fr: string | undefined,
  it: string | undefined,
  ja: string | undefined,
];

export const SOURCE_FILE_REL = "src/DocumentBar.tsx";

const SOURCE_CODE = `import { t, tt } from "virtual:i18n-works";

export function DocumentBar({ count }: Props) {
  return (
    <header className="toolbar">
      <button className="primary">
        {t("Save the current document", {
          hint: "primary toolbar button",
        })}
      </button>
      <button>{t("Delete draft")}</button>
      <span>{tt("{count} files", { count })}</span>
    </header>
  );
}
`;

export const PADDED_SOURCE = `${Array.from({ length: 26 }, (_, index) => `// line ${index + 1}`).join("\n")}\n${SOURCE_CODE}`;
export const SAVE_DOC_OFFSET = PADDED_SOURCE.indexOf('t("Save the current document"');

export const MESSAGES: readonly MessageTuple[] = [
  ["msg_01a4e91c2b8f4011", "Save", "Guardar", "Speichern", "Enregistrer", "Salva", "保存"],
  [
    "msg_923318e749b24471",
    "Save the current document",
    "Guardar el documento actual",
    "Dokument speichern",
    "Enregistrer le document",
    "Salva il documento corrente",
    "現在のドキュメントを保存",
  ],
  [
    "msg_3e0f6720ad674ecc",
    "Welcome back, {name}",
    "Bienvenido de nuevo, {name}",
    "Willkommen zurück, {name}",
    "Bon retour, {name}",
    "Bentornato, {name}",
    "おかえりなさい、{name}",
  ],
  [
    "msg_466162dd47aa422d",
    "{count, plural, one {# file} other {# files}}",
    "{count, plural, one {# archivo} other {# archivos}}",
    "{count, plural, one {# Datei} other {# Dateien}}",
    "{count, plural, one {# fichier} other {# fichiers}}",
    "{count, plural, one {# file} other {# file}}",
    "{count} 件のファイル",
  ],
  [
    "msg_8da6c62a9b6c404a",
    "Search documents…",
    "Buscar documentos…",
    "Dokumente durchsuchen…",
    "Rechercher des documents…",
    "Cerca documenti…",
    "ドキュメントを検索…",
  ],
  [
    "msg_aa998498e3f34042",
    "Export as PDF",
    "Exportar como PDF",
    "Als PDF exportieren",
    "Exporter en PDF",
    "Esporta come PDF",
    "PDFとしてエクスポート",
  ],
  [
    "msg_b2d10d6412b7468f",
    "Keyboard shortcuts",
    "Atajos de teclado",
    "Tastenkürzel",
    "Raccourcis clavier",
    "Scorciatoie da tastiera",
    "キーボードショートカット",
  ],
  [
    "msg_71be891a2c254792",
    "Dark mode",
    "Modo oscuro",
    "Dunkler Modus",
    "Mode sombre",
    "Modalità scura",
    "ダークモード",
  ],
  [
    "msg_ea354074c68e4d24",
    "Auto-save enabled",
    "Autoguardado activado",
    "Automatisch speichern aktiv",
    "Enregistrement auto activé",
    "Salvataggio auto attivo",
    "自動保存が有効",
  ],
  [
    "msg_ce2ee8a852a84ff2",
    "Unsaved changes",
    "Cambios sin guardar",
    "Ungespeicherte Änderungen",
    "Modifications non enregistrées",
    "Modifiche non salvate",
    "未保存の変更",
  ],
  ["msg_65d9b4c1af4e4c2e", "Online", "En línea", "Online", "En ligne", "Online", "オンライン"],
  ["msg_12c7a243b3cf4fb8", "Offline", "Sin conexión", "Offline", "Hors ligne", "Offline", "オフライン"],
  [
    "msg_f355c3f7c00743bd",
    "Version history",
    "Historial de versiones",
    "Versionsverlauf",
    "Historique des versions",
    "Cronologia versioni",
    "バージョン履歴",
  ],
  [
    "msg_4018e567cbe446b1",
    "Billing & plan",
    "Facturación y plan",
    "Abrechnung & Tarif",
    "Facturation et forfait",
    "Fatturazione e piano",
    "請求とプラン",
  ],
  [
    "msg_e9fd23bd43754fb5",
    "Invite collaborators",
    "Invitar colaboradores",
    "Mitarbeitende einladen",
    "Inviter des collaborateurs",
    "Invita collaboratori",
    undefined,
  ],
  [
    "msg_a33b20de3efe4e3d",
    "Archive project",
    "Archivar proyecto",
    "Projekt archivieren",
    "Archiver le projet",
    "Archivia progetto",
    undefined,
  ],
  [
    "msg_07e8680677044205",
    "Delete draft",
    undefined,
    "Entwurf löschen",
    "Supprimer le brouillon",
    "Elimina bozza",
    undefined,
  ],
  [
    "msg_0b9c61aa92284ebe",
    "Share with team",
    undefined,
    "Mit Team teilen",
    "Partager avec l'équipe",
    undefined,
    undefined,
  ],
];

export const COST_CALLS: CallCost[] = [
  {
    at: "2026-11-18T10:12:00.000Z",
    cost: 0.00241,
    id: "call_01",
    ids: ["msg_01"],
    inputTokens: 2840,
    locale: "de",
    model: "claude-haiku-5-5",
    outputTokens: 4620,
    provider: "anthropic",
    sourceLocale: "en",
  },
  {
    at: "2026-11-24T14:35:00.000Z",
    cost: 0.00192,
    id: "call_02",
    ids: ["msg_02"],
    inputTokens: 2150,
    locale: "fr",
    model: "claude-haiku-5-5",
    outputTokens: 3810,
    provider: "anthropic",
    sourceLocale: "en",
  },
  {
    at: "2026-11-29T09:04:00.000Z",
    cost: 0.00084,
    id: "call_03",
    ids: ["msg_03"],
    inputTokens: 1420,
    locale: "es",
    model: "gpt-4.1-mini",
    outputTokens: 2190,
    provider: "openai",
    sourceLocale: "en",
  },
  {
    at: "2026-12-04T16:20:00.000Z",
    cost: 0.00218,
    id: "call_04",
    ids: ["msg_04"],
    inputTokens: 2510,
    locale: "de",
    model: "claude-haiku-5-5",
    outputTokens: 4120,
    provider: "anthropic",
    sourceLocale: "en",
  },
  {
    at: "2026-12-07T11:45:00.000Z",
    cost: 0.00164,
    id: "call_05",
    ids: ["msg_05"],
    inputTokens: 1890,
    locale: "es",
    model: "claude-haiku-5-5",
    outputTokens: 3240,
    provider: "anthropic",
    sourceLocale: "en",
  },
  {
    at: "2026-12-09T18:10:00.000Z",
    cost: 0.00112,
    id: "call_06",
    ids: ["msg_06"],
    inputTokens: 1640,
    locale: "it",
    model: "gpt-4.1-mini",
    outputTokens: 2680,
    provider: "openai",
    sourceLocale: "en",
  },
  {
    at: "2026-12-11T08:52:00.000Z",
    cost: 0.00078,
    id: "call_07",
    ids: ["msg_07"],
    inputTokens: 1120,
    locale: "ja",
    model: "gpt-4.1-mini",
    outputTokens: 1940,
    provider: "openai",
    sourceLocale: "en",
  },
  {
    at: "2026-12-12T19:15:00.000Z",
    id: "call_08",
    ids: ["msg_08"],
    inputTokens: 1250,
    locale: "ja",
    model: "gemini-3.5-flash-lite",
    outputTokens: 1790,
    provider: "gemini",
    sourceLocale: "en",
  },
];

export const JSON_PREVIEW = [
  "{",
  '  "registry": { "total": 20, "active": 18, "orphaned": 2, "byComponent": { "App": 3, "Checkout": 4, ... } },',
  '  "averageCoverage": 0.7685,',
  '  "locales": [',
  '    { "locale": "de", "translated": 18, "total": 18, "coverage": 1, "missing": [], "outdated": [], "orphanedKeys": [] },',
  '    { "locale": "es", "translated": 16, "total": 18, "coverage": 0.8889, "missing": ["msg_07e8680677044205", ...], ... }',
  "  ]",
  "}",
].join("\n");
