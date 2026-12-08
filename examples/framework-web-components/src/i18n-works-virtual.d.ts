declare module "virtual:i18n-works" {
  export const locales: string[];
  export function t(source: string, values?: Record<string, unknown>): string;
}
