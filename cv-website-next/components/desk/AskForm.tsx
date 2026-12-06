'use client'

import { useState, type FormEvent } from 'react'
import ThreadLink from '@/components/ui/ThreadLink'

type Labels = { label: string; ph: string; btn: string; try: string; sugg: string[]; empty: string; wait: string; fail: string }

/**
 * "Ask the atelier": the question goes to /api/ask (phase 7), which answers only from the
 * facts on the desk. Until then a failed call says so plainly.
 */
export default function AskForm({ lang, labels }: { lang: string; labels: Labels }) {
  const [q, setQ] = useState('')
  const [state, setState] = useState<{ kind: 'empty' | 'wait' | 'answer' | 'fail'; text: string }>({ kind: 'empty', text: labels.empty })

  async function ask(question: string) {
    const text = question.trim().slice(0, 300)
    if (!text) return
    setState({ kind: 'wait', text: labels.wait })
    const noteQ = document.querySelector<HTMLElement>('#it-ask .q')
    const noteA = document.querySelector<HTMLElement>('#it-ask .a')
    if (noteQ) noteQ.textContent = `Q. ${text}`
    if (noteA) noteA.textContent = '…'
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: text, lang }),
      })
      if (!res.ok) throw new Error(String(res.status))
      const data = (await res.json()) as { answer?: string }
      if (!data.answer) throw new Error('empty')
      setState({ kind: 'answer', text: data.answer })
      if (noteA) noteA.textContent = data.answer
    } catch {
      setState({ kind: 'fail', text: labels.fail })
      if (noteA) noteA.textContent = labels.fail
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    ask(q)
  }

  return (
    <>
      <form className="line" onSubmit={submit}>
        <label>
          {labels.label}
          <input value={q} onChange={e => setQ(e.target.value)} maxLength={300} placeholder={labels.ph} autoComplete="off" />
        </label>
        <ThreadLink type="submit" disabled={state.kind === 'wait'}>
          {labels.btn}
        </ThreadLink>
      </form>
      <p className="sugg">
        {labels.try}{' '}
        {labels.sugg.map((s, i) => (
          <span key={s}>
            {i > 0 && <i>/</i>}
            <button
              type="button"
              onClick={() => {
                setQ(s)
                ask(s)
              }}
            >
              {s}
            </button>
          </span>
        ))}
      </p>
      <div className={state.kind === 'answer' ? 'ans' : 'ans empty'} aria-live="polite">
        {state.text}
      </div>
    </>
  )
}
