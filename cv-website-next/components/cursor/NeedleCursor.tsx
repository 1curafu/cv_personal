'use client'

import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { fixedStep } from '@/lib/fixedStep'

export type CursorLabels = { open: string; visit: string; drag: string }

/**
 * Things the needle reacts to. `data-cur="drag"` (or any label key) overrides the guess;
 * `data-cur-label` gives the tag's text directly (desk items name themselves), `none` hides the tag.
 */
const HOT = 'a[href], button, [data-cur], [data-cur-label], canvas, summary'

/**
 * The atelier cursor (SPEC 5): a sewing needle with a terracotta thread that trails
 * behind it (a small verlet rope that sleeps when still) and a garment tag that names
 * what a click will do. Only on devices with a fine pointer; never with reduced motion.
 * Add `grab` to `document.documentElement.dataset.cur` while dragging.
 */
export default function NeedleCursor({ labels }: { labels: CursorLabels }) {
  const cur = useRef<HTMLDivElement>(null)
  const tag = useRef<HTMLSpanElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const lab = useRef(labels)
  useEffect(() => {
    lab.current = labels
  }, [labels])

  useEffect(() => {
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const el = cur.current
    const cv = canvas.current
    const tg = cv?.getContext('2d')
    if (!fine || reduce || !el || !cv || !tg) return

    const root = document.documentElement
    // shown only after the first pointer move, so the thread never hangs from the corner
    let seen = false
    const cx = gsap.quickTo(el, 'x', { duration: 0.06, ease: 'power2' })
    const cy = gsap.quickTo(el, 'y', { duration: 0.06, ease: 'power2' })

    const DPR = Math.min(2, devicePixelRatio || 1)
    const NPT = 18
    const SEG = 7
    const EYE = 26
    let rope: { x: number; y: number; px: number; py: number }[] | null = null
    let box: number[] | null = null
    let awake = 30
    const size = () => {
      cv.width = innerWidth * DPR
      cv.height = innerHeight * DPR
      tg.setTransform(DPR, 0, 0, DPR, 0, 0)
      box = null
      awake = 30
    }
    size()

    /** Pulls the thread's segments back to their length; the first point hangs on the needle. */
    const relax = (r: { x: number; y: number }[]) => {
      for (let it = 0; it < 4; it++)
        for (let i = 1; i < NPT; i++) {
          const a = r[i - 1]
          const b = r[i]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d = Math.hypot(dx, dy) || 1
          const f = (d - SEG) / d
          if (i === 1) {
            b.x -= dx * f
            b.y -= dy * f
          } else {
            a.x += dx * f * 0.5
            a.y += dy * f * 0.5
            b.x -= dx * f * 0.5
            b.y -= dy * f * 0.5
          }
        }
    }
    const due = fixedStep()
    const tick = () => {
      const steps = due(performance.now())
      if (!seen) return
      if (document.body.classList.contains('scissors')) {
        if (box) {
          tg.clearRect(box[0], box[1], box[2] - box[0], box[3] - box[1])
          box = null
        }
        return
      }
      const ax = Number(gsap.getProperty(el, 'x')) + EYE
      const ay = Number(gsap.getProperty(el, 'y')) + EYE
      if (!rope) rope = Array.from({ length: NPT }, (_, i) => ({ x: ax, y: ay + i * SEG, px: ax, py: ay + i * SEG }))
      const r0 = rope[0]
      const moved = Math.abs(ax - r0.x) + Math.abs(ay - r0.y) > 0.1
      if (moved) awake = 40
      if (awake <= 0) return
      r0.x = r0.px = ax
      r0.y = r0.py = ay
      let kin = 0
      for (let n = 0; n < steps; n++) {
        kin = 0
        for (let i = 1; i < NPT; i++) {
          const p = rope[i]
          const vx = (p.x - p.px) * 0.9
          const vy = (p.y - p.py) * 0.9 + 0.32
          p.px = p.x
          p.py = p.y
          p.x += vx
          p.y += vy
          kin += Math.abs(vx) + Math.abs(vy - 0.32)
        }
        relax(rope)
      }
      if (steps && !moved && kin < 0.25) awake--
      if (box) tg.clearRect(box[0], box[1], box[2] - box[0], box[3] - box[1])
      let x0 = 1e9
      let y0 = 1e9
      let x1 = -1e9
      let y1 = -1e9
      tg.beginPath()
      tg.moveTo(rope[0].x, rope[0].y)
      for (let i = 1; i < NPT - 1; i++) {
        const p = rope[i]
        const q = rope[i + 1]
        tg.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2)
      }
      tg.lineTo(rope[NPT - 1].x, rope[NPT - 1].y)
      for (const p of rope) {
        x0 = Math.min(x0, p.x)
        y0 = Math.min(y0, p.y)
        x1 = Math.max(x1, p.x)
        y1 = Math.max(y1, p.y)
      }
      tg.strokeStyle = '#B86A47'
      tg.lineWidth = 1.7
      tg.lineCap = 'round'
      tg.stroke()
      box = [x0 - 6, y0 - 6, x1 + 6, y1 + 6]
    }
    gsap.ticker.add(tick)

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      if (!seen) {
        seen = true
        gsap.set(el, { x: e.clientX, y: e.clientY })
        rope = null
        root.classList.add('cur-on')
        el.hidden = false
        cv.hidden = false
      }
      cx(e.clientX)
      cy(e.clientY)
      const raw = e.target instanceof Element ? e.target : null
      // SPEC 4: tag is never shown during the story, nor over desk HUD / header / lamp cord
      const deskEl = document.querySelector('.desk')
      const onStory = !!deskEl && !deskEl.classList.contains('live')
      const suppressOnDeskUi = onStory || (!!deskEl && !!raw?.closest('.deskui, header, .cord, .tourcap'))
      const hit = suppressOnDeskUi ? null : raw?.closest<HTMLElement>(HOT) ?? null
      const t = hit?.dataset.cur === 'none' ? null : hit
      let text = ''
      if (t) {
        const ownEl = raw?.closest<HTMLElement>('[data-cur-label]')
        const own = (t as HTMLElement).dataset.curLabel || (t.matches('canvas') ? ownEl?.dataset.curLabel : undefined)
        const want = (t as HTMLElement).dataset.cur as keyof CursorLabels | undefined
        if (own) text = own
        else if (want && want in lab.current) text = lab.current[want]
        else if (t.matches('a[href^="http"], a[href^="mailto"]')) text = lab.current.visit
        else if (t.matches('canvas')) text = lab.current.drag
        else text = lab.current.open
      }
      const busy = root.dataset.cur === 'grab' || document.body.classList.contains('scissors')
      if (tag.current && text && tag.current.textContent !== text) tag.current.textContent = text
      el.classList.toggle('big', !!t && !busy && !suppressOnDeskUi)
    }
    const hide = () => el.classList.remove('big')
    addEventListener('pointermove', move, { passive: true })
    addEventListener('resize', size)
    addEventListener('scroll', hide, { passive: true })
    return () => {
      gsap.ticker.remove(tick)
      removeEventListener('pointermove', move)
      removeEventListener('resize', size)
      removeEventListener('scroll', hide)
      root.classList.remove('cur-on')
      tg.clearRect(0, 0, cv.width, cv.height)
    }
  }, [])

  return (
    <>
      <canvas ref={canvas} className="thrc" aria-hidden="true" hidden />
      <div ref={cur} className="cur" aria-hidden="true" hidden>
        <svg className="ndl" viewBox="0 0 34 34">
          <defs>
            <linearGradient id="needle-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fbf8f2" />
              <stop offset=".55" stopColor="#bdb6aa" />
              <stop offset="1" stopColor="#8e877b" />
            </linearGradient>
          </defs>
          <path d="M1 1 L25.2 23.6 Q28.6 27.4 26.8 28.6 Q25.6 30.2 22.4 26.4 Z" fill="url(#needle-grad)" />
          <ellipse cx="25" cy="26.6" rx="2.3" ry=".75" transform="rotate(46 25 26.6)" fill="#0E0E10" opacity=".75" />
        </svg>
        <span ref={tag} className="tag">
          {labels.open}
        </span>
        <svg className="scs" viewBox="0 0 64 64" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="4">
            <circle cx="14" cy="18" r="9" />
            <circle cx="14" cy="46" r="9" />
          </g>
          <path d="M21 23 L60 40 L58 43 L22 29Z M21 41 L60 24 L58 21 L22 35Z" fill="#c9c2b8" />
        </svg>
      </div>
    </>
  )
}
