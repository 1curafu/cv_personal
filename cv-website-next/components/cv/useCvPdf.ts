'use client'

import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import type { CvDoc } from '@/content/cvDoc'

/** Makes the PDF in the browser and saves it; shows a paper slip when done or failed. */
export function useCvPdf(doc: CvDoc, lang: string, labels: { saved: string; fail: string }, forWho?: string) {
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
      a.download = pdfName(doc.name, lang, forWho)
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

  return { busy, download }
}
