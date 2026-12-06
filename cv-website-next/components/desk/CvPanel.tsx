'use client'

import { useState, type FormEvent } from 'react'
import PdfButton from '@/components/cv/PdfButton'
import { rich } from '@/components/ui/Rich'
import ThreadLink from '@/components/ui/ThreadLink'
import { person } from '@/content/cv'
import { applyTailored, type CvDoc, type Tailored } from '@/content/cvDoc'
import type { Locale } from '@/i18n'

const ROMAN = ['i', 'ii', 'iii']

type Props = {
  lang: Locale
  baseDoc: CvDoc
  spec: [string, string][]
  labels: {
    for: string
    anyone: string
    pdf: string
    plain: string
    write: string
    th: string
    tp: string
    tl: string
    tph: string
    tb: string
    wait: string
    fail: string
    pdfUi: { print: string; making: string; fail: string; saved: string }
  }
}

/**
 * The CV panel on the desk (SPEC 4, PLAN phase 7.2): downloads the PDF, links to the
 * plain CV, and lets a visitor tailor and reprint the sheet for a company or role.
 */
export default function CvPanel({ lang, baseDoc, spec, labels }: Props) {
  const [who, setWho] = useState('')
  const [tailored, setTailored] = useState<Tailored | null>(null)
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
      setTailored({ who: data.who || clean, summary: data.summary, highlights: data.highlights, order: data.order })
      window.dispatchEvent(new CustomEvent('atelier:print', { detail: `${labels.for} ${clean}` }))
    } catch {
      setErr(labels.fail)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <dl className="spec">
        {[...spec, [labels.for, tailored ? tailored.who : labels.anyone]].map(([k, v], i) => (
          <div key={i}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="acts">
        <PdfButton doc={doc} lang={lang} forWho={tailored?.who} labels={{ ...labels.pdfUi, pdf: labels.pdf }} feature />
        <ThreadLink href={`/${lang}/cv`}>{labels.plain}</ThreadLink>
        <ThreadLink href={`mailto:${person.email}`}>{labels.write}</ThreadLink>
      </p>

      <div className="tailor">
        <h3>{rich(labels.th)}</h3>
        <p>{labels.tp}</p>
        <form className="line" onSubmit={onSubmit}>
          <label>
            {labels.tl}
            <input value={who} onChange={e => setWho(e.target.value)} maxLength={80} placeholder={labels.tph} autoComplete="off" />
          </label>
          <ThreadLink type="submit" disabled={busy}>
            {labels.tb}
          </ThreadLink>
        </form>
        {busy && <p className="meta">{labels.wait}</p>}
        {err && <p className="meta">{err}</p>}
        {tailored && !busy && (
          <div className="tout" aria-live="polite">
            <p className="tk">
              {labels.for} <b>{tailored.who}</b>
            </p>
            <p className="ts">{tailored.summary}</p>
            <ol className="steps">
              {tailored.highlights.map((h, i) => (
                <li key={i}>
                  <i>{ROMAN[i]}.</i>
                  <span>{h}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </>
  )
}
