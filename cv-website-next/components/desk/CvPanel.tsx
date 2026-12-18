'use client'

import { useState, type FormEvent } from 'react'
import PdfButton from '@/components/cv/PdfButton'
import { rich } from '@/components/ui/Rich'
import ThreadLink from '@/components/ui/ThreadLink'
import { person } from '@/content/cv'
import { applyTailored, type CvDoc, type Tailored } from '@/content/cvDoc'
import type { Locale } from '@/i18n'
import { saveTailoredCv, useSavedTailored } from '@/lib/deskState'

const ROMAN = ['i', 'ii', 'iii']

type Props = {
  lang: Locale
  baseDoc: CvDoc
  enDoc?: CvDoc
  spec: [string, string][]
  labels: {
    for: string
    anyone: string
    pdf: string
    pdfEn: string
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
 * Persists the tailored copy across panel switches and carries it into `/[lang]/cv`.
 */
export default function CvPanel({ lang, baseDoc, enDoc, spec, labels }: Props) {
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
        <PdfButton doc={doc} lang={lang} forWho={tailored?.who} labels={{ ...labels.pdfUi, pdf: labels.pdf }} />
        {enDoc && lang !== 'en' && (
          <PdfButton doc={enDoc} lang="en" labels={{ ...labels.pdfUi, pdf: labels.pdfEn }} />
        )}
        <ThreadLink href={`/${lang}/cv`}>{labels.plain}</ThreadLink>
        <ThreadLink href={`mailto:${person.email}`} dir="mail">
          {labels.write}
        </ThreadLink>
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
        {(busy || err || tailored) && (
          <div className="tout" aria-live="polite">
            {busy && <p className="meta wait">{labels.wait}</p>}
            {err && !busy && <p className="meta">{err}</p>}
            {tailored && !busy && (
              <>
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
                <p className="acts">
                  <PdfButton doc={doc} lang={lang} forWho={tailored.who} labels={{ ...labels.pdfUi, pdf: labels.pdf }} />
                  <ThreadLink href={`/${lang}/cv`}>{labels.plain}</ThreadLink>
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </>
  )
}
