'use client'

import { useEffect, useState } from 'react'
import { ago, type Commit } from '@/lib/commits'

/**
 * The latest public commits, straight from GitHub: in the Story panel on the desk and under the
 * archive in the magazine. Looks again every five minutes while the page is in view. Without an
 * answer nothing is shown, no list is better than a wrong one.
 */
export default function LiveCommits({ label, lang }: { label: string; lang: string }) {
  const [list, setList] = useState<Commit[]>([])

  useEffect(() => {
    let alive = true
    const load = () => {
      if (document.hidden) return
      fetch('/api/commit')
        .then(r => (r.ok ? r.json() : null))
        .then((d: { list?: Commit[] } | null) => {
          if (alive && d?.list?.length) setList(d.list)
        })
        .catch(() => {})
    }
    load()
    const every = setInterval(load, 300_000)
    return () => {
      alive = false
      clearInterval(every)
    }
  }, [])

  if (!list.length) return null
  return (
    <section className="gh" aria-label={label}>
      <h3 className="gh-h">{label}</h3>
      <ol>
        {list.map(c => (
          <li key={c.hash}>
            <a href={c.url} target="_blank" rel="noopener noreferrer">
              {c.msg}
            </a>
            <span>{[c.repo, c.hash, ago(c.date, lang)].filter(Boolean).join(' · ')}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
