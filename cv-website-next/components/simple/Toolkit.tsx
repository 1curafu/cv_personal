'use client'

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { madeOf, skills, usedIn } from '@/content/cv'
import { sceneFor, type Scene } from '@/lib/buttonPile'
import type { Mounted } from './buttons/mount'
import './toolkit.css'

type Labels = Record<
  'best' | 'good' | 'learn' | 'at' | 'none' | 'site' | 'name' | 'hint' | 'holds' | 'pick' | 'tools' | 'shake',
  string
>

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect
const MOST = Math.max(...madeOf.map(p => p.tools.length))

const canDraw = () => {
  try {
    return !!document.createElement('canvas').getContext('webgl')
  } catch {
    return false
  }
}

/** Type that falls in letter by letter; words stay whole. The text itself is on the parent's label. */
function Letters({ text, from = 0, step = 22, n = 0 }: { text: string; from?: number; step?: number; n?: number }) {
  const words = text.split(' ')
  const starts = words.map((_, i) => n + words.slice(0, i).reduce((a, w) => a + w.length + 1, 0))
  return words.map((word, i) => (
    <span key={i}>
      {i > 0 && ' '}
      <span className="word">
        {[...word].map((ch, k) => (
          <span key={k} className="l" style={{ '--d': `${from + (starts[i] + k) * step}ms` } as CSSProperties}>
            <span className="w" style={{ '--h': `${(starts[i] + k) * 28}ms` } as CSSProperties}>
              {ch}
            </span>
          </span>
        ))}
      </span>
    </span>
  ))
}

/**
 * The toolkit as a pile of sewing buttons (approved mockup of 22 December 2026): they fall in,
 * can be thrown around, and a project sews its own onto a strip of cloth. The better I know a
 * tool, the bigger its button. Everything comes from content/cv.ts.
 */
export default function Toolkit({ title, labels, about }: { title: string; labels: Labels; about: string[] }) {
  const root = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const foot = useRef<HTMLDivElement>(null)
  const ground = useRef<HTMLCanvasElement>(null)
  const body = useRef<HTMLCanvasElement>(null)
  const thread = useRef<HTMLCanvasElement>(null)
  const pile = useRef<Mounted | null>(null)
  const touched = useRef(false)
  const [hot, setHot] = useState<string | null>(null)
  const [project, setProject] = useState<number | null>(null)
  const [jolt, setJolt] = useState(0)

  const sew = (i: number | null) => {
    setHot(null)
    setProject(i)
    pile.current?.choose(i === null ? [] : madeOf[i].tools)
  }
  const sewRef = useRef(sew)
  useEffect(() => {
    sewRef.current = sew
  })

  // The room is made before the magazine measures its pins; the drawing itself comes when it is near.
  useClientLayoutEffect(() => {
    const el = root.current
    if (!el || !head.current || !ground.current || !body.current || !thread.current) return
    if (!canDraw()) return
    const layers = { ground: ground.current, body: body.current, thread: thread.current }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let gone = false
    let loading = false
    let near = false
    let seen = false
    let scene: Scene
    let width = 0
    let height = 0

    const lay = () => {
      width = el.clientWidth
      if (!('live' in el.dataset)) return
      height = innerHeight
      const top = head.current?.offsetHeight ?? 0
      scene = sceneFor(width, top, MOST, height - top - (foot.current?.offsetHeight ?? 0) - 14)
      el.style.setProperty('--room', `${(scene.floor + scene.tape) * scene.u - top}px`)
    }
    el.dataset.live = ''
    lay()

    const begin = () => {
      if (!seen || !pile.current || 'in' in el.dataset) return
      el.dataset.in = ''
      pile.current.start()
    }
    // no drawing (any more): the list says it all
    const plain = () => {
      pile.current?.destroy()
      pile.current = null
      delete el.dataset.live
      el.style.removeProperty('--room')
      ScrollTrigger.refresh()
    }
    const load = async () => {
      if (loading) return
      loading = true
      try {
        const { mountButtons } = await import('./buttons/mount')
        const css = getComputedStyle(el)
        if (gone) return
        const m = await mountButtons(layers, skills, scene, {
          still,
          light: document.documentElement.classList.contains('light'),
          serif: css.getPropertyValue('--font-cormorant') || 'Georgia',
          sans: css.getPropertyValue('--font-manrope') || 'sans-serif',
          onHot: setHot,
          // the first project is sewn by itself, so everyone sees what the strip is for
          onFallen: () => !touched.current && sewRef.current(0),
          onGone: plain,
        })
        if (gone) return m.destroy()
        pile.current = m
        // the width may have changed while the fonts were loading
        m.relayout(scene)
        m.show(near)
        begin()
      } catch {
        if (!gone) plain()
      }
    }

    const nearby = new IntersectionObserver(
      ([e]) => {
        near = e.isIntersecting
        if (near) void load()
        pile.current?.show(near)
      },
      { rootMargin: '700px 0px' },
    )
    nearby.observe(el)
    const inView = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        seen = true
        inView.disconnect()
        begin()
      },
      { rootMargin: '0px 0px -40% 0px' },
    )
    inView.observe(el)
    const again = () => {
      lay()
      pile.current?.relayout(scene)
    }
    const resized = new ResizeObserver(() => {
      if (el.clientWidth !== width) again()
    })
    resized.observe(el)
    // phones change the height all the time while scrolling, and there it does not matter
    const taller = () => {
      if (matchMedia('(hover: hover)').matches && Math.abs(innerHeight - height) > 24) again()
    }
    addEventListener('resize', taller)
    const theme = new MutationObserver(() => pile.current?.setLight(document.documentElement.classList.contains('light')))
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    // the heading is taller or shorter once the web fonts are in
    let fonts = true
    void document.fonts?.ready.then(() => {
      if (fonts) again()
    })

    return () => {
      gone = true
      fonts = false
      nearby.disconnect()
      inView.disconnect()
      resized.disconnect()
      removeEventListener('resize', taller)
      theme.disconnect()
      pile.current?.destroy()
      pile.current = null
      delete el.dataset.in
    }
  }, [])

  const nameOf = (key: string) => (key === 'site' ? labels.site : key)
  const level = skills.find(s => s.name === hot)?.level ?? 3
  const at = hot ? usedIn(hot).map(nameOf) : []
  const said = hot ?? (project === null ? labels.name : nameOf(madeOf[project].key))
  const line = hot
    ? `${level > 3 ? labels.best : level === 3 ? labels.good : labels.learn}, ${at.length ? labels.at.replace('{x}', at.join(', ')) : labels.none}`
    : project === null
      ? labels.hint
      : `${about[project]} ${labels.holds}`

  // "The <i>Toolkit</i>": the part before the accent, and the accent
  const [, before = '', accent = title] = title.match(/^(.*?)<i>(.*?)<\/i>/) ?? []

  return (
    <div className="tk" id="tools" ref={root}>
      <canvas ref={ground} className="tk-ground" aria-hidden="true" />
      <canvas ref={body} className="tk-body" data-cur="none" aria-hidden="true" />
      <canvas ref={thread} className="tk-thread" aria-hidden="true" />
      <div className="wrap tk-head" ref={head}>
        <h3 aria-label={before + accent} data-jolt={jolt ? (jolt % 2 ? 'a' : 'b') : undefined}>
          <span aria-hidden="true">
            {before && (
              <>
                <Letters text={before.trim()} from={60} step={55} />{' '}
              </>
            )}
            <i>
              <Letters text={accent} from={60} step={55} n={before.length} />
            </i>
          </span>
        </h3>
        <div className="tk-pj" role="group" aria-label={labels.pick}>
          {madeOf.map((p, i) => (
            <button
              key={p.key}
              type="button"
              className="tk-btn"
              aria-label={nameOf(p.key)}
              aria-pressed={project === i}
              onClick={() => {
                touched.current = true
                sew(project === i ? null : i)
              }}
            >
              <span aria-hidden="true">
                <Letters text={nameOf(p.key)} from={380 + i * 110} step={20} />
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="tk-room" />
      <div className="wrap tk-foot" ref={foot}>
        <p className="tk-vh" aria-live="polite">
          {`${said}. ${line}`}
        </p>
        <p className="tk-say" aria-hidden="true">
          <b key={said}>
            {said.split(' ').map((w, i, all) => (
              <span key={i}>
                {i > 0 && ' '}
                <span className="word">
                  {[...w].map((ch, k) => (
                    <span key={k} className="c" style={{ '--d': `${(all.slice(0, i).join(' ').length + k) * 20}ms` } as CSSProperties}>
                      {ch}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </b>
          <span key={line}>
            {line.split(' ').map((w, i) => (
              <span key={i}>
                {i > 0 && ' '}
                <span className="c" style={{ '--d': `${70 + i * 22}ms` } as CSSProperties}>
                  {w}
                </span>
              </span>
            ))}
          </span>
        </p>
        <button
          type="button"
          className="tk-btn tk-shake"
          aria-label={labels.shake}
          onClick={() => {
            setJolt(n => n + 1)
            pile.current?.shake()
          }}
        >
          <span aria-hidden="true">
            <Letters text={labels.shake} from={900} />
          </span>
        </button>
      </div>
      <ul className="wrap tk-list" aria-label={labels.tools}>
        {skills.map(s => (
          <li key={s.name}>
            <button type="button" onFocus={() => pile.current?.focus(s.name)} onBlur={() => pile.current?.focus(null)}>
              {s.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
