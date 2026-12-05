'use client'

import { useState } from 'react'
import ThreadLink from '@/components/ui/ThreadLink'
import { useToast } from '@/components/ui/Toast'
import type { CvDoc } from '@/content/cvDoc'

type Labels = { back: string; pdf: string; print: string; making: string; fail: string; saved: string }

/** Back, Download PDF and Print, above the sheet. The PDF is made in the browser. */
export default function CvActions({ doc, lang, labels, backHref }: { doc: CvDoc; lang: string; labels: Labels; backHref: string }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)

  async function download() {
    if (busy) return
    setBusy(true)
    try {
      const { buildCvPdf, pdfName } = await import('@/lib/pdf')
      const bytes = await buildCvPdf(doc)
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      a.download = pdfName(doc.name, lang)
      document.body.appendChild(a)
      a.click()
      setTimeout(() => {
        URL.revokeObjectURL(url)
        a.remove()
      }, 1500)
      toast(labels.saved)
    } catch {
      toast(labels.fail, 4600)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="pl-bar">
      <ThreadLink href={backHref} dir="back">
        {labels.back}
      </ThreadLink>
      <span className="pl-acts">
        <ThreadLink onClick={download} dir="download" aria-busy={busy}>
          {busy ? labels.making : labels.pdf}
        </ThreadLink>
        <ThreadLink onClick={() => window.print()}>{labels.print}</ThreadLink>
      </span>
    </div>
  )
}
