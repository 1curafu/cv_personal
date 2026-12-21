'use client'

import { useState } from 'react'
import { skills, usedIn } from '@/content/cv'

type Labels = { best: string; good: string; learn: string; hint: string; site: string }

const TIERS = [
  { key: 'best', min: 4, max: 5 },
  { key: 'good', min: 3, max: 3 },
  { key: 'learn', min: 1, max: 2 },
] as const

/**
 * The toolkit as a page of type: the better I know a tool, the bigger its name. Pointing at
 * one (or tapping it) names the projects it is at work in.
 */
export default function Toolkit({ labels }: { labels: Labels }) {
  const [on, setOn] = useState<string | null>(null)
  const tier = TIERS.find(t => skills.some(s => s.name === on && s.level >= t.min && s.level <= t.max))
  const places = on ? usedIn(on).map(p => (p === 'site' ? labels.site : p)) : []

  return (
    <div className="tools" id="tools">
      <dl onPointerLeave={e => e.pointerType === 'mouse' && setOn(null)}>
        {TIERS.map(t => (
          <div key={t.key} className={`tier ${t.key}`}>
            <dt>{labels[t.key]}</dt>
            <dd>
              {skills
                .filter(s => s.level >= t.min && s.level <= t.max)
                .map(s => (
                  <button
                    key={s.name}
                    type="button"
                    className="tool"
                    aria-pressed={on === s.name}
                    onPointerEnter={e => e.pointerType === 'mouse' && setOn(s.name)}
                    onFocus={() => setOn(s.name)}
                    onClick={() => setOn(s.name)}
                  >
                    <span>{s.name}</span>
                  </button>
                ))}
            </dd>
          </div>
        ))}
      </dl>
      <p className="tool-at" aria-live="polite">
        {on ? (
          <>
            <b>{on}</b>
            <span>{places.length ? places.join(' · ') : tier && labels[tier.key]}</span>
          </>
        ) : (
          <span>{labels.hint}</span>
        )}
      </p>
    </div>
  )
}
