'use client'

import ThreadLink from '@/components/ui/ThreadLink'
import type { CvDoc } from '@/content/cvDoc'
import { useCvPdf } from './useCvPdf'

type Labels = { back: string; pdf: string; print: string; making: string; fail: string; saved: string }

/** Back, Download PDF and Print, above the sheet. The PDF is made in the browser. */
export default function CvActions({ doc, lang, forWho, labels, backHref }: { doc: CvDoc; lang: string; forWho?: string; labels: Labels; backHref: string }) {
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
        <ThreadLink onClick={() => window.print()} dir="internal">
          {labels.print}
        </ThreadLink>
      </span>
    </div>
  )
}
