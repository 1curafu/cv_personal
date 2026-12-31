import { htmlLang, isLocale, negotiateLocale, swapLocale } from '@/i18n/locales'

describe('negotiateLocale', () => {
  it('prefers the remembered choice', () => {
    expect(negotiateLocale('de-CH,de;q=0.9', 'ru')).toBe('ru')
  })
  it('ignores a cookie that is not a language', () => {
    expect(negotiateLocale('de', 'xx')).toBe('de')
  })
  it('follows Accept-Language by weight', () => {
    expect(negotiateLocale('fr;q=0.9,ru;q=0.8,de;q=0.85')).toBe('de')
  })
  it('maps Ukrainian (uk) to the ua segment', () => {
    expect(negotiateLocale('uk-UA,uk;q=0.9,en;q=0.5')).toBe('ua')
  })
  it('falls back to English', () => {
    expect(negotiateLocale('fr-FR,it;q=0.5')).toBe('en')
    expect(negotiateLocale(null)).toBe('en')
    expect(negotiateLocale('de;q=0')).toBe('en')
  })
})

describe('swapLocale', () => {
  it('keeps the rest of the path', () => {
    expect(swapLocale('/de/work/parity', 'ru')).toBe('/ru/work/parity')
    expect(swapLocale('/en', 'ua')).toBe('/ua')
  })
  it('adds a language to a path without one', () => {
    expect(swapLocale('/', 'de')).toBe('/de')
    expect(swapLocale('/cv', 'de')).toBe('/de/cv')
  })
})

it('uses uk for the HTML language of ua', () => {
  expect(htmlLang('ua')).toBe('uk')
  expect(htmlLang('de')).toBe('de')
  expect(isLocale('ua')).toBe(true)
  expect(isLocale('uk')).toBe(false)
})
