import type { CvDoc, CvEntry } from '@/content/cvDoc'

/** TrueType files in /public/fonts (jsPDF needs TTF; its built-in fonts have no Cyrillic). */
export const PDF_FONTS = [
  { file: 'Manrope-400.ttf', family: 'Manrope', style: 'normal' },
  { file: 'Manrope-700.ttf', family: 'Manrope', style: 'bold' },
  { file: 'Cormorant-500.ttf', family: 'Cormorant', style: 'normal' },
  { file: 'Cormorant-500-italic.ttf', family: 'Cormorant', style: 'italic' },
] as const

/** Reads a font as base64: in the browser from /fonts, in tests from disk. */
export type FontLoader = (file: string) => Promise<string>

export const browserFonts: FontLoader = async file => {
  const buf = await (await fetch(`/fonts/${file}`)).arrayBuffer()
  let bin = ''
  const bytes = new Uint8Array(buf)
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

type RGB = [number, number, number]
const INK: RGB = [14, 14, 16]
const SOFT: RGB = [100, 96, 90]
const BODY: RGB = [52, 50, 46]
const ACC: RGB = [154, 82, 54]

/**
 * The CV on A4 in the mockup's layout: labels in a terracotta margin column (Cormorant
 * italic), facts on the right (Manrope). Returns the PDF as bytes.
 */
export async function buildCvPdf(d: CvDoc, loadFont: FontLoader = browserFonts): Promise<ArrayBuffer> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const data = await Promise.all(PDF_FONTS.map(f => loadFont(f.file)))
  PDF_FONTS.forEach((f, i) => {
    doc.addFileToVFS(f.file, data[i])
    doc.addFont(f.file, f.family, f.style)
  })
  doc.setProperties({ title: `${d.name} · ${d.mark[0]}`, author: d.name, subject: d.role })

  const L = 50
  const X = 172
  const R = 545
  const W = R - X
  let y = 70
  const set = (family: string, style: string, size: number, c: RGB) => {
    doc.setFont(family, style)
    doc.setFontSize(size)
    doc.setTextColor(...c)
  }
  const need = (h: number) => {
    if (y + h > 790) {
      doc.addPage()
      y = 64
    }
  }
  const para = (t: string, size: number, c: RGB, x = X, w = W, style = 'normal') => {
    set('Manrope', style, size, c)
    for (const line of doc.splitTextToSize(t, w) as string[]) {
      need(size + 4)
      doc.text(line, x, y)
      y += size * 1.45
    }
  }

  set('Cormorant', 'italic', 11.5, ACC)
  doc.text(d.mark[0], L, y - 18)
  doc.text(d.mark[1], L, y - 4)
  set('Cormorant', 'normal', 34, INK)
  doc.text(d.name, X, y)
  y += 22
  para(d.role, 10.5, INK, X, W, 'bold')
  y += 1
  para(d.contact.map(c => c.text).join('   ·   '), 8.4, SOFT)
  y += 6
  doc.setDrawColor(...INK)
  doc.setLineWidth(0.8)
  doc.line(L, y, R, y)
  y += 22

  /** How many lines a text takes in the given font, to keep an entry on one page. */
  const count = (t: string, style: string, size: number, w: number) => {
    set('Manrope', style, size, BODY)
    return (doc.splitTextToSize(t, w) as string[]).length
  }
  const height = (e: CvEntry) =>
    e.row
      ? count(e.text ?? '', 'normal', 9.2, W - 92) * 13
      : (e.title ? 13 : 0) +
        (e.sub ? count(e.sub, 'normal', 8.4, W) * 8.4 * 1.45 : 0) +
        (e.text ? count(e.text, 'normal', 9.4, W) * 9.4 * 1.45 : 0) +
        (e.list ?? []).reduce((h, l) => h + count(l, 'normal', 9.4, W - 14) * 13.6, 0)

  for (const s of d.sections) {
    const label = () => {
      set('Cormorant', 'italic', 13.5, s.tailored ? INK : ACC)
      doc.text(doc.splitTextToSize(s.label, X - L - 14) as string[], L, y)
    }
    // A section starts on a new page if its first entry would not fit.
    need(Math.min(height(s.items[0]) + 10, 300))
    label()
    s.items.forEach((e, k) => {
      if (k) y += 7
      // An entry never splits: it moves to the next page, and the section's label comes with it.
      if (k && y + height(e) > 790) {
        doc.addPage()
        y = 64
        label()
      }
      if (e.row) {
        need(14)
        set('Manrope', 'bold', 9.2, INK)
        doc.text(e.title ?? '', X, y)
        set('Manrope', 'normal', 9.2, SOFT)
        for (const line of doc.splitTextToSize(e.text ?? '', W - 92) as string[]) {
          doc.text(line, X + 92, y)
          y += 13
        }
        y -= 6
        return
      }
      if (e.title) {
        need(16)
        set('Manrope', 'bold', 10, INK)
        const tw = e.date ? W - doc.getTextWidth(e.date) - 16 : W
        const lines = doc.splitTextToSize(e.title, tw) as string[]
        doc.text(lines, X, y)
        if (e.date) {
          set('Manrope', 'normal', 8.8, SOFT)
          doc.text(e.date, R, y, { align: 'right' })
        }
        y += 13 * lines.length
      }
      if (e.sub) para(e.sub, 8.4, SOFT)
      if (e.text) para(e.text, 9.4, BODY)
      for (const l of e.list ?? []) {
        need(14)
        set('Manrope', 'normal', 9.4, ACC)
        doc.text('–', X, y)
        set('Manrope', 'normal', 9.4, BODY)
        for (const line of doc.splitTextToSize(l, W - 14) as string[]) {
          doc.text(line, X + 12, y)
          y += 13.6
        }
      }
      y -= 2
    })
    y += 12
    doc.setDrawColor(210, 204, 194)
    doc.setLineWidth(0.5)
    doc.line(L, y, R, y)
    y += 20
  }

  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p)
    set('Manrope', 'normal', 7.8, SOFT)
    doc.text(d.name, L, 812)
    doc.text(`${d.foot}   ${p} / ${pages}`, R, 812, { align: 'right' })
  }
  return doc.output('arraybuffer')
}

/** File name for the download, e.g. Mykhailo-Khimich-CV-de.pdf. */
export const pdfName = (name: string, lang: string, who?: string) =>
  [name.replace(/\s+/g, '-'), 'CV', lang, who && who.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 30)]
    .filter(Boolean)
    .join('-') + '.pdf'
