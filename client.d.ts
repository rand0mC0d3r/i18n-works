declare module "virtual:i18n-works" {
  export const locales: readonly string[];
  export function getLocale(): string;
  export function getVersion(): number;
  export function resolveSupported(preferred?: readonly string[]): string;
  export function setLocale(locale: string): Promise<void>;
  export function subscribe(listener: (locale: string) => void): () => void;
  export function t(source: string, values?: Record<string, unknown>): string;
  export function tauto(source: string, hint: string): string;
  export function tauto(source: string, values?: Record<string, unknown>, hint?: string): string;
  export function tt(source: string, values?: Record<string, unknown>, hint?: string): string;
}
