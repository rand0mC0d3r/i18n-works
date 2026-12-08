import { t } from "virtual:i18n-works";

export function greeting(name: string): string {
  return t("Hello {name}, welcome to plain TypeScript", { name });
}

export function fileSummary(count: number): string {
  return t("{count} files", { count });
}
