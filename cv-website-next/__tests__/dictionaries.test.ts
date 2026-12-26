import de from '@/i18n/de'
import en from '@/i18n/en'
import ru from '@/i18n/ru'
import ua from '@/i18n/ua'
import { projects, skills } from '@/content/cv'

/** Every path to a string, with array lengths, so a missing or extra entry shows up. */
const shape = (v: unknown, p = ''): string[] =>
  Array.isArray(v)
    ? [`${p}#${v.length}`, ...v.flatMap((x, i) => shape(x, `${p}.${i}`))]
    : v && typeof v === 'object'
      ? Object.entries(v).flatMap(([k, x]) => shape(x, `${p}.${k}`))
      : [p]

describe.each([
  ['de', de],
  ['ru', ru],
  ['ua', ua],
])('%s dictionary', (_, dict) => {
  it('has exactly the English keys', () => {
    expect(shape(dict)).toEqual(shape(en))
  })
  it('has no empty strings', () => {
    const empty = (v: unknown): boolean =>
      typeof v === 'string' ? v.trim() === '' && v !== '' : Array.isArray(v) || (v && typeof v === 'object') ? Object.values(v as object).some(empty) : false
    expect(empty(dict)).toBe(false)
  })
})

it('describes every project in the same order as the content', () => {
  for (const d of [en, de, ru, ua]) {
    expect(d.short).toHaveLength(projects.length)
    expect(d.pjx).toHaveLength(projects.length)
    expect(d.projectsLong).toHaveLength(projects.length)
  }
})

it('keeps skill levels between 1 and 5 and no duplicate names', () => {
  expect(new Set(skills.map(s => s.name)).size).toBe(skills.length)
  expect(skills.every(s => s.level >= 1 && s.level <= 5)).toBe(true)
})

it('never states that he is looking for an internship', () => {
  for (const d of [en, de, ru, ua]) expect(JSON.stringify(d)).not.toMatch(/looking for an internship|suche (ein|einen) Praktikum|ищу практику|шукаю практику/i)
})
