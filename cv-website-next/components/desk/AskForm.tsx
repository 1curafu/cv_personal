'use client'

import { useState, type FormEvent } from 'react'
import ThreadLink from '@/components/ui/ThreadLink'
import { saveAskState, useSavedAsk } from '@/lib/deskState'

type Labels = { label: string; ph: string; btn: string; try: string; sugg: string[]; empty: string; wait: string; fail: string }

/**
 * "Ask the atelier": sends the question to /api/ask, which answers only from the facts
 * on the desk. Persists the last Q&A across panel switches and mirrors it onto the sticky note.
 */
export default function AskForm({ lang, labels }: { lang: string; labels: Labels }) {
  const saved = useSavedAsk(lang)
  const [q, setQ] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'wait' | 'fail'>('idle')

  const inputValue = q ?? saved?.q ?? ''
  const displayKind = status === 'wait' ? 'wait' : status === 'fail' ? 'fail' : saved ? 'answer' : 'empty'
  const displayText =
    status === 'wait' ? labels.wait : status === 'fail' ? labels.fail : saved ? saved.answer : labels.empty

  async function ask(question: string) {
    const text = question.trim().slice(0, 300)
    if (!text) return
    setQ(text)
    setStatus('wait')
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
      saveAskState({ q: text, answer: data.answer, lang })
      setStatus('idle')
      if (noteA) noteA.textContent = data.answer
    } catch {
      setStatus('fail')
      if (noteA) noteA.textContent = labels.fail
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void ask(inputValue)
  }

  return (
    <>
      <form className="line" onSubmit={submit}>
        <label>
          {labels.label}
          <input value={inputValue} onChange={e => setQ(e.target.value)} maxLength={300} placeholder={labels.ph} autoComplete="off" />
        </label>
        <ThreadLink type="submit" disabled={status === 'wait'}>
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
                void ask(s)
              }}
            >
              {s}
            </button>
          </span>
        ))}
      </p>
      <div className={displayKind === 'answer' ? 'ans' : 'ans empty'} aria-live="polite">
        {displayText}
      </div>
    </>
  )
}
