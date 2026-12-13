declare module "virtual:i18n-works" {
  export const locales: readonly string[];
  export function getLocale(): string;
  export function setLocale(locale: string): Promise<void>;
  export function subscribe(listener: (locale: string) => void): () => void;
  export function t(source: string, values?: Record<string, unknown>): string;
  export function tt(source: string, values: Record<string, unknown>, context?: string): string;
  export function tauto(source: string, valuesOrHint?: Record<string, unknown> | string, hint?: string): string;
}
