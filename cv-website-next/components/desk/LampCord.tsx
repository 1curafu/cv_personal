'use client'

import gsap from 'gsap'
import { useTheme } from 'next-themes'
import { useEffect, useRef, useState } from 'react'
import { snd } from '@/lib/sound'
import { flipTheme } from '@/lib/themeFlip'

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The lamp cord at the top right of the desk (SPEC 4, PLAN phase 6.4). Pull it down
 * or click it to switch light and dark with a circular reveal from the brass knob.
 */
export default function LampCord({ labels }: { labels: { light: string; dark: string } }) {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  const knob = useRef<HTMLSpanElement>(null)
  const drag = useRef<{ y0: number; max: number } | null>(null)
  const skip = useRef(false)
  /** The pull a click plays, and whether its switch is still to come. */
  const pull = useRef<gsap.core.Timeline | null>(null)
  const due = useRef(false)

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])
  const dark = !mounted || resolvedTheme !== 'light'
  const label = dark ? labels.light : labels.dark

  const knobXY = (): [number, number] => {
    const b = knob.current?.getBoundingClientRect()
    return b ? [b.left + b.width / 2, b.top + b.height / 2] : [innerWidth - 38, 62]
  }

  const setPull = (v: number) => btn.current?.style.setProperty('--pull', `${v}px`)

  const spring = () => {
    const el = btn.current
    if (!el) return
    if (reduced()) setPull(0)
    else gsap.to(el, { '--pull': '0px', duration: 1.2, ease: 'elastic.out(1,.28)' })
  }

  /** A new pull takes over from the last one; a switch that was still to come happens now. */
  const takeOver = () => {
    pull.current?.kill()
    pull.current = null
    if (btn.current) gsap.killTweensOf(btn.current)
    if (due.current) trigger()
  }
  useEffect(() => () => void pull.current?.kill(), [])

  const trigger = () => {
    due.current = false
    const [x, y] = knobXY()
    snd.click()
    flipTheme(setTheme, x, y)
  }

  return (
    <button
      ref={btn}
      type="button"
      className="cord tip"
      aria-label={label}
      data-tip={label}
      onPointerDown={e => {
        if (e.button !== 0) return
        drag.current = { y0: e.clientY, max: 0 }
        e.currentTarget.setPointerCapture(e.pointerId)
        takeOver()
      }}
      onPointerMove={e => {
        const d = drag.current
        if (!d) return
        const v = Math.max(0, Math.min(80, e.clientY - d.y0))
        d.max = Math.max(d.max, v)
        setPull(v > 44 ? 44 + (v - 44) * 0.4 : v)
      }}
      onPointerUp={() => {
        const d = drag.current
        if (!d) return
        const m = d.max
        drag.current = null
        if (m < 4) return
        skip.current = true
        if (m > 30) trigger()
        spring()
      }}
      onPointerCancel={() => {
        if (!drag.current) return
        drag.current = null
        spring()
      }}
      onClick={() => {
        if (skip.current) {
          skip.current = false
          return
        }
        const el = btn.current
        if (!el || reduced()) {
          trigger()
          return
        }
        takeOver()
        due.current = true
        pull.current = gsap
          .timeline()
          .to(el, { '--pull': '34px', duration: 0.16, ease: 'power2.in' })
          .add(trigger)
          .to(el, { '--pull': '0px', duration: 1.2, ease: 'elastic.out(1,.28)' })
      }}
    >
      <span className="cl" aria-hidden="true" />
      <span ref={knob} className="ck" aria-hidden="true" />
    </button>
  )
}
