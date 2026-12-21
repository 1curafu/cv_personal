'use client'

import { useEffect, useState } from 'react'

type Commit = { hash: string; msg: string; date?: string; url: string }

/**
 * Latest commit row inside Panel 05 (Story), matching the prototype's `spec` row
 * right under "From a Python course to founder".
 */
export default function LatestCommitRow({ label, lang }: { label: string; lang: string }) {
  const [commit, setCommit] = useState<Commit | null>(null)

  useEffect(() => {
    let alive = true
    fetch('/api/commit')
      .then(r => (r.ok ? r.json() : null))
      .then((c: Commit | null) => {
        if (alive && c?.msg) setCommit(c)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  // GitHub out of reach: no row is better than a wrong one
  if (!commit) return null
  const when = commit.date
    ? new Date(commit.date).toLocaleDateString(lang === 'ua' ? 'uk' : lang, { day: 'numeric', month: 'short', year: 'numeric' })
    : ''

  return (
    <dl className="spec">
      <div>
        <dt>{label}</dt>
        <dd>
          <a href={commit.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600, display: 'block' }}>
            {commit.msg}
          </a>
          <span style={{ fontSize: 12.5, opacity: 0.6 }}>
            {[commit.hash, when].filter(Boolean).join(' · ')}
          </span>
        </dd>
      </div>
    </dl>
  )
}
