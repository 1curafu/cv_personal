'use client'

import { useState, type FormEvent } from 'react'
import CvActions from '@/components/cv/CvActions'
import CvDocument from '@/components/cv/CvDocument'
import { rich } from '@/components/ui/Rich'
import ThreadLink from '@/components/ui/ThreadLink'
import { applyTailored, type CvDoc, type Tailored } from '@/content/cvDoc'
import type { Locale } from '@/i18n'
import { saveTailoredCv, useSavedTailored } from '@/lib/deskState'

type Props = {
  lang: Locale
  baseDoc: CvDoc
  enDoc?: CvDoc
  backHref: string
  labels: { back: string; pdf: string; pdfEn: string; print: string; making: string; fail: string; saved: string }
  tailorLabels: { th: string; tl: string; tph: string; tb: string; wait: string; fail: string }
}

/**
 * Interactive wrapper for `/[lang]/cv` (PLAN phase 7.2): lets visitors tailor the
 * sheet and PDF for a specific company or role right on the plain CV page.
 */
export default function CvSheetClient({ lang, baseDoc, enDoc, backHref, labels, tailorLabels }: Props) {
  const tailored = useSavedTailored(lang)
  const [who, setWho] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const doc = tailored ? applyTailored(baseDoc, tailored) : baseDoc

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const clean = who.replace(/\s+/g, ' ').trim().slice(0, 80)
    if (!clean || busy) return
    setBusy(true)
    setErr('')
    try {
      const res = await fetch('/api/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ who: clean, lang }),
      })
      if (!res.ok) throw new Error(String(res.status))
      const data = (await res.json()) as Tailored
      if (!data.summary || !data.highlights?.length) throw new Error('bad')
      saveTailoredCv({ who: data.who || clean, summary: data.summary, highlights: data.highlights, order: data.order }, lang)
    } catch {
      setErr(tailorLabels.fail)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <CvActions doc={doc} enDoc={enDoc} lang={lang} forWho={tailored?.who} labels={labels} backHref={backHref} />
      <form className="pl-tailor" onSubmit={onSubmit}>
        <label>
          <span>{rich(tailorLabels.th)}</span>
          <input value={who} onChange={e => setWho(e.target.value)} maxLength={80} placeholder={tailorLabels.tph} aria-label={tailorLabels.tl} autoComplete="off" />
        </label>
        <ThreadLink type="submit" disabled={busy}>
          {busy ? tailorLabels.wait : tailorLabels.tb}
        </ThreadLink>
        {err && <p className="pl-err">{err}</p>}
      </form>
      <CvDocument doc={doc} />
    </>
  )
}
