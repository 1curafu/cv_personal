'use client'

import ThreadLink from '@/components/ui/ThreadLink'
import type { CvDoc } from '@/content/cvDoc'
import { useCvPdf } from './useCvPdf'

/** "Download PDF" anywhere on the site (the printer panel on the desk). */
export default function PdfButton({
  doc,
  lang,
  forWho,
  labels,
  feature,
}: {
  doc: CvDoc
  lang: string
  forWho?: string
  labels: { pdf: string; making: string; fail: string; saved: string }
  feature?: boolean
}) {
  const { busy, download } = useCvPdf(doc, lang, labels, forWho)
  return (
    <ThreadLink onClick={download} dir="download" aria-busy={busy} feature={feature}>
      {busy ? labels.making : labels.pdf}
    </ThreadLink>
  )
}
