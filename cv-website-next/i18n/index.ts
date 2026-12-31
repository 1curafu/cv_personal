import type { Dict } from './en'
import type { Locale } from './locales'

export type { Dict }
export * from './locales'

const loaders: Record<Locale, () => Promise<Dict>> = {
  en: () => import('./en').then(m => m.default),
  de: () => import('./de').then(m => m.default),
  ru: () => import('./ru').then(m => m.default),
  ua: () => import('./ua').then(m => m.default),
}

export const getDictionary = (l: Locale) => loaders[l]()
