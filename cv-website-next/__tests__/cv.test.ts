/** @jest-environment node */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import de from '@/i18n/de'
import en from '@/i18n/en'
import ru from '@/i18n/ru'
import ua from '@/i18n/ua'
import { cvDoc } from '@/content/cvDoc'
import { buildCvPdf, pdfName, PDF_FONTS } from '@/lib/pdf'

const fromDisk = async (file: string) => readFileSync(join(process.cwd(), 'public/fonts', file)).toString('base64')
const dicts = { en, de, ru, ua }

describe.each(Object.entries(dicts))('CV in %s', (lang, t) => {
  const doc = cvDoc(t)

  it('has every section, in order, with the five projects', () => {
    const l = t.cvdoc.labels
    expect(doc.sections.map(s => s.label)).toEqual([
      l.profile, l.now, l.experience, l.projects, l.education, l.skills, l.languages, l.references,
    ])
    expect(doc.sections[3].items.map(e => e.title)).toEqual(['Parity', 'Agent Island', 'Fitcheck AI', 'Zurich Invite', 'After Effects Video'])
  })

  it('keeps private details off the page', () => {
    const text = JSON.stringify(doc)
    expect(text).not.toMatch(/\+41|\+380|geboren|born|nationality|Staatsangeh|\b\d{4}\s?[A-Z][a-z]+strasse/i)
    expect(text).not.toMatch(/looking for an internship|suche.{0,20}Praktikum/i)
    expect(text).not.toMatch(/khimich\.dev/)
    expect(text).not.toMatch(/<\/?(em|i)>/)
  })

  it('builds a PDF with the fonts embedded', async () => {
    const bytes = new Uint8Array(await buildCvPdf(doc, fromDisk))
    const head = Buffer.from(bytes.subarray(0, 5)).toString('latin1')
    expect(head).toBe('%PDF-')
    const body = Buffer.from(bytes).toString('latin1')
    expect(body).toMatch(/FontFile2/)
    expect(bytes.length).toBeGreaterThan(20_000)
    expect(pdfName(doc.name, lang)).toBe(`Mykhailo-Khimich-CV-${lang}.pdf`)
  }, 20_000)
})

it('puts a tailored note second, for a company', () => {
  const doc = cvDoc(en, { who: 'For Acme AG', summary: 'Why I fit.', highlights: ['One', 'Two'], order: ['zurich-invite', 'parity'] })
  expect(doc.sections[1]).toMatchObject({ label: 'For Acme AG', tailored: true })
  expect(doc.sections[4].items.map(e => e.title)).toEqual(['Zurich Invite', 'Parity'])
  expect(pdfName(doc.name, 'en', 'Acme AG / Zürich')).toBe('Mykhailo-Khimich-CV-en-Acme-AG-Zürich.pdf')
})

it('ships every font the PDF needs', () => {
  for (const f of PDF_FONTS) expect(readFileSync(join(process.cwd(), 'public/fonts', f.file)).length).toBeGreaterThan(10_000)
})
