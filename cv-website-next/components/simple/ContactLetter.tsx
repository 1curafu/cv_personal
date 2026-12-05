'use client'

import { useState, type FormEvent } from 'react'

type Labels = {
  dear: string
  name: string
  mail: string
  msg: string
  send: string
  subject: string
  sending: string
  sent: string
  error: string
}

/** "Dear editor": the contact form, sent through /api/contact (Resend). */
export default function ContactLetter({ labels }: { labels: Labels }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setState('sending')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: String(data.get('name') ?? ''),
          email: String(data.get('email') ?? ''),
          subject: labels.subject,
          message: String(data.get('message') ?? ''),
        }),
      })
      if (!res.ok) throw new Error(String(res.status))
      form.reset()
      setState('sent')
    } catch {
      setState('error')
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <p className="k" style={{ margin: 0 }}>
        {labels.dear}
      </p>
      <label>
        {labels.name}
        <input name="name" autoComplete="name" required maxLength={120} />
      </label>
      <label>
        {labels.mail}
        <input name="email" type="email" autoComplete="email" required maxLength={200} />
      </label>
      <label>
        {labels.msg}
        <textarea name="message" rows={4} required maxLength={5000} />
      </label>
      <button className="btn" type="submit" disabled={state === 'sending'}>
        {state === 'sending' ? labels.sending : labels.send} <span aria-hidden="true">↵</span>
      </button>
      <p role="status" style={{ margin: 0, fontWeight: 700 }}>
        {state === 'sent' ? labels.sent : state === 'error' ? labels.error : ''}
      </p>
    </form>
  )
}
