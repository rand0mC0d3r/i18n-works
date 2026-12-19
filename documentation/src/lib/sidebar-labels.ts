import { t } from "virtual:i18n-works";

/**
 * Translates Starlight sidebar labels at build time through `i18n-works`.
 * Proper nouns, framework/bundler names, and API identifiers are omitted so they stay verbatim.
 */
const SIDEBAR_LABELS: Record<string, string> = {
  "Getting started": t("Getting started"),
  Overview: t("Overview"),
  Installation: t("Installation"),
  "Installation with AI": t("Installation with AI"),
  "Install by framework": t("Install by framework"),
  "Plain TypeScript": t("Plain TypeScript"),
  "Web Components": t("Web Components"),
  "Install by bundler": t("Install by bundler"),
  "CMS integrations": t("CMS integrations"),
  "How it works": t("How it works"),
  "Phase 0 - Writing strings": t("Phase 0 - Writing strings"),
  "Phase 1 - Extract and identify": t("Phase 1 - Extract and identify"),
  "Phase 2 - Translate": t("Phase 2 - Translate"),
  "Phase 3 - Transform": t("Phase 3 - Transform"),
  "Dev server": t("Dev server"),
  Guides: t("Guides"),
  "Delivery modes": t("Delivery modes"),
  "CI builds per locale": t("CI builds per locale"),
  "Runtime locale switcher": t("Runtime locale switcher"),
  "Locale groups": t("Locale groups"),
  "WordPress REST API": t("WordPress REST API"),
  "API examples": t("API examples"),
  Configuration: t("Configuration"),
  "Plugin options": t("Plugin options"),
  "Configuration examples": t("Configuration examples"),
  Providers: t("Providers"),
  "Choosing a provider": t("Choosing a provider"),
  "Provider options": t("Provider options"),
  "Multiple providers and fallback": t("Multiple providers and fallback"),
  "Custom providers": t("Custom providers"),
  Maintenance: t("Maintenance"),
  "Orphans and retention": t("Orphans and retention"),
  "Command-line tool": t("Command-line tool"),
  "Prune command": t("Prune command"),
  "Browse command": t("Browse command"),
  Debugging: t("Debugging"),
  Reference: t("Reference"),
  Reliability: t("Reliability"),
  Upgrading: t("Upgrading"),
  Packages: t("Packages"),
  "Dist & bundle footprint": t("Dist & bundle footprint"),
  "Versioning and releases": t("Versioning and releases"),
  "Framework support": t("Framework support"),
  "Bundler matrix": t("Bundler matrix"),
  Adapters: t("Adapters"),
  "Version notes": t("Version notes"),
  "Known limitations": t("Known limitations"),
  "Design rules": t("Design rules"),
  Comparison: t("Comparison"),
  Contributing: t("Contributing"),
  "Monorepo architecture": t("Monorepo architecture"),
  "Test coverage and release": t("Test coverage and release"),
};

export function translateSidebarLabel(label: string): string {
  return SIDEBAR_LABELS[label] ?? label;
}
