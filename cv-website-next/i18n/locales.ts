/** The four site languages. `ua` is the URL segment; the HTML language code is `uk`. */
export const locales = ['en', 'de', 'ru', 'ua'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'en'

/** Name of the cookie that remembers a language picked in the menu. */
export const LANG_COOKIE = 'atelier-lang'

/** Native names for the language menu. */
export const localeNames: Record<Locale, string> = {
  en: 'English',
  de: 'Deutsch',
  ru: 'Русский',
  ua: 'Українська',
}

export const isLocale = (v: unknown): v is Locale =>
  typeof v === 'string' && (locales as readonly string[]).includes(v)

/** BCP 47 code for `<html lang>`, hreflang and Intl. */
export const htmlLang = (l: Locale) => (l === 'ua' ? 'uk' : l)

/**
 * Picks a language for a visitor without one in the URL:
 * the remembered choice first, then the browser's Accept-Language (by weight), else English.
 */
export function negotiateLocale(acceptLanguage: string | null | undefined, cookie?: string | null): Locale {
  if (isLocale(cookie)) return cookie
  const wanted = (acceptLanguage ?? '')
    .split(',')
    .map((part, i) => {
      const [tag, ...params] = part.trim().toLowerCase().split(';')
      const q = params.map(p => p.trim()).find(p => p.startsWith('q='))
      return { base: tag.split('-')[0], q: q ? Number(q.slice(2)) || 0 : 1, i }
    })
    .filter(w => w.base && w.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i)
  for (const { base } of wanted) {
    const l = base === 'uk' ? 'ua' : base
    if (isLocale(l)) return l
  }
  return defaultLocale
}

/** The same path in another language: `/de/work/parity` → `/ru/work/parity`. */
export function swapLocale(pathname: string, to: Locale): string {
  const parts = pathname.split('/')
  if (isLocale(parts[1])) parts[1] = to
  else parts.splice(1, 0, to)
  const out = parts.join('/')
  return out.endsWith('/') && out.length > 1 ? out.slice(0, -1) : out
}
