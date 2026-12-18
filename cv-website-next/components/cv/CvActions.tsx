'use client'

import PdfButton from '@/components/cv/PdfButton'
import ThreadLink from '@/components/ui/ThreadLink'
import type { CvDoc } from '@/content/cvDoc'
import { useCvPdf } from './useCvPdf'

type Labels = { back: string; pdf: string; pdfEn: string; print: string; making: string; fail: string; saved: string }

/** Back, Download PDF (plus English PDF on non-English pages) and Print, above the sheet. */
export default function CvActions({
  doc,
  enDoc,
  lang,
  forWho,
  labels,
  backHref,
}: {
  doc: CvDoc
  enDoc?: CvDoc
  lang: string
  forWho?: string
  labels: Labels
  backHref: string
}) {
  const { busy, download } = useCvPdf(doc, lang, labels, forWho)
  return (
    <div className="pl-bar">
      <ThreadLink href={backHref} dir="back">
        {labels.back}
      </ThreadLink>
      <span className="pl-acts">
        <ThreadLink onClick={download} dir="download" aria-busy={busy}>
          {busy ? labels.making : labels.pdf}
        </ThreadLink>
        {enDoc && lang !== 'en' && (
          <PdfButton doc={enDoc} lang="en" labels={{ ...labels, pdf: labels.pdfEn }} />
        )}
        <ThreadLink onClick={() => window.print()} dir="internal">
          {labels.print}
        </ThreadLink>
      </span>
    </div>
  )
}
