// src/i18n/config.ts
export const locales = ['en', 'fa'] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

const RTL_LOCALES = new Set<Locale>(['fa']);

export function isRtl(locale: Locale): boolean {
  return RTL_LOCALES.has(locale);
}
