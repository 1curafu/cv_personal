'use client'

import gsap from 'gsap'
import { useEffect, useRef, type ReactNode } from 'react'
import { snd } from '@/lib/sound'
import type { OpenKey } from './layout'

const FOC = 'a[href],button:not([disabled]),input:not([disabled]),textarea,select,[tabindex]:not([tabindex="-1"])'
const small = () => innerWidth <= 860
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Tracing paper on a clip, laid out like a garment spec sheet (SPEC 4). Slides in from the
 * right on a desktop; on a phone it is a bottom sheet you can drag taller or flick away.
 * Focus stays inside while it is open and goes back to the object that opened it.
 */
export default function Panel({
  open,
  no,
  title,
  close,
  onClose,
  onGo,
  children,
}: {
  open: string | null
  no: string
  title: string
  close: string
  onClose: () => void
  onGo: (key: OpenKey | 'replay') => void
  children: ReactNode
}) {
  const el = useRef<HTMLElement>(null)
  const sc = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const x = useRef<HTMLButtonElement>(null)
  const ret = useRef<HTMLElement | null>(null)
  const was = useRef<string | null>(null)
  const full = useRef(false)

  const halfY = () => Math.round((el.current?.offsetHeight ?? 0) * 0.45)

  // in, out, and a fresh page when another object is opened
  useEffect(() => {
    const p = el.current
    if (!p) return
    const before = was.current
    was.current = open
    if (open && !before) {
      ret.current = document.activeElement as HTMLElement | null
      full.current = false
      snd.rustle(0.35)
      gsap.killTweensOf(p)
      p.style.visibility = 'visible'
      if (sc.current) sc.current.scrollTop = 0
      setTimeout(() => x.current?.focus({ preventScroll: true }), 40)
      const kids = p.querySelectorAll('.pbody > *')
      gsap.killTweensOf(kids)
      if (reduced()) {
        gsap.set(p, { x: 0, y: small() ? halfY() : 0, rotation: 0 })
        gsap.set(kids, { clearProps: 'opacity,transform' })
        return
      }
      gsap.fromTo(
        p,
        small() ? { x: 0, y: p.offsetHeight * 1.05, rotation: 0 } : { x: p.offsetWidth + 44, y: 0, rotation: 2.2 },
        { x: 0, y: small() ? halfY() : 0, rotation: 0, duration: 1, ease: 'expo.out' },
      )
      gsap.fromTo(kids, { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.04, duration: 0.5, ease: 'expo.out', delay: 0.12 })
    } else if (open && before && open !== before) {
      snd.rustle(0.35)
      if (sc.current) sc.current.scrollTop = 0
      const kids = p.querySelectorAll('.pbody > *')
      gsap.killTweensOf(kids)
      if (reduced()) gsap.set(kids, { clearProps: 'opacity,transform' })
      else gsap.fromTo(kids, { y: 24, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.04, duration: 0.5, ease: 'expo.out' })
    } else if (!open && before) {
      const back = ret.current
      if (back?.isConnected) back.focus({ preventScroll: true })
      const hide = () => {
        p.style.visibility = 'hidden'
      }
      gsap.killTweensOf(p)
      if (reduced()) return hide()
      gsap.to(p, {
        x: small() ? 0 : p.offsetWidth + 44,
        y: small() ? p.offsetHeight * 1.05 : 0,
        rotation: small() ? 0 : 2.2,
        duration: 0.5,
        ease: 'power3.in',
        onComplete: hide,
      })
    }
  }, [open])

  // the window changed size: the paper takes its place for the new layout at once
  useEffect(() => {
    if (!open) return
    const size = () => {
      const p = el.current
      if (!p) return
      gsap.killTweensOf(p)
      gsap.set(p, { x: 0, y: small() && !full.current ? halfY() : 0, rotation: 0 })
    }
    addEventListener('resize', size)
    return () => removeEventListener('resize', size)
  }, [open])

  // focus stays inside
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      const p = el.current
      if (e.key !== 'Tab' || !p) return
      const f = [...p.querySelectorAll<HTMLElement>(FOC)].filter(n => n.getClientRects().length)
      if (!f.length) return
      const a = f[0]
      const z = f[f.length - 1]
      const cur = document.activeElement
      if (!p.contains(cur)) {
        e.preventDefault()
        a.focus()
      } else if (e.shiftKey && cur === a) {
        e.preventDefault()
        z.focus()
      } else if (!e.shiftKey && cur === z) {
        e.preventDefault()
        a.focus()
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [open])

  // phone: drag the top to make it taller, or flick it away
  useEffect(() => {
    const h = head.current
    const p = el.current
    const s = sc.current
    if (!h || !p || !s) return
    let d: { y0: number; base: number; t: number } | null = null
    const down = (e: PointerEvent) => {
      if (!small() || !was.current || (e.target as Element).closest('button')) return
      d = { y0: e.clientY, base: +gsap.getProperty(p, 'y'), t: performance.now() }
      h.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (d) gsap.set(p, { y: Math.max(0, d.base + e.clientY - d.y0) })
    }
    const up = (e: PointerEvent) => {
      if (!d) return
      const dy = e.clientY - d.y0
      const v = dy / Math.max(1, performance.now() - d.t)
      const H = p.offsetHeight
      const y = d.base + dy
      d = null
      if (y > H * 0.72 || (v > 1 && dy > 40)) return onClose()
      full.current = y < H * 0.25 || v < -0.6
      const targetY = full.current ? 0 : halfY()
      if (reduced()) gsap.set(p, { y: targetY })
      else gsap.to(p, { y: targetY, duration: 0.5, ease: 'expo.out' })
    }
    const scroll = () => {
      if (small() && was.current && !full.current && s.scrollTop > 24) {
        full.current = true
        if (reduced()) gsap.set(p, { y: 0 })
        else gsap.to(p, { y: 0, duration: 0.5, ease: 'expo.out' })
      }
    }
    h.addEventListener('pointerdown', down)
    h.addEventListener('pointermove', move)
    h.addEventListener('pointerup', up)
    h.addEventListener('pointercancel', up)
    s.addEventListener('scroll', scroll, { passive: true })
    return () => {
      h.removeEventListener('pointerdown', down)
      h.removeEventListener('pointermove', move)
      h.removeEventListener('pointerup', up)
      h.removeEventListener('pointercancel', up)
      s.removeEventListener('scroll', scroll)
    }
  }, [onClose])

  return (
    <aside
      ref={el}
      className="panel"
      role="dialog"
      aria-modal={open ? 'true' : undefined}
      aria-hidden={open ? undefined : 'true'}
      aria-labelledby="desk-pno"
      onClick={e => {
        const g = (e.target as Element).closest<HTMLElement>('[data-go]')
        if (!g || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        onGo(g.dataset.go as OpenKey | 'replay')
      }}
    >
      <svg className="clip" viewBox="0 0 96 44" aria-hidden="true">
        <defs>
          <linearGradient id="clg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a484e" />
            <stop offset="1" stopColor="#1d1c20" />
          </linearGradient>
        </defs>
        <path d="M28 21 C 26 3, 70 3, 68 21" fill="none" stroke="#b9b3a8" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M34 21 C 33 10, 63 10, 62 21" fill="none" stroke="#8d877c" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M10 19 h76 l-4 19 q-1 4 -5 4 h-58 q-4 0 -5 -4 z" fill="url(#clg)" />
        <path d="M12 22 h72" stroke="rgba(255,255,255,.18)" strokeWidth="1.5" />
      </svg>
      <div ref={sc} className="sheetp">
        <div ref={head} className="phead">
          <span className="grip" aria-hidden="true" />
          <p className="pno" id="desk-pno">
            <i>No. {no}</i>
            <span>{title}</span>
          </p>
          <button ref={x} className="x" type="button" onClick={onClose}>
            {close}
            <span aria-hidden="true">✕</span>
          </button>
        </div>
        <div className="pbody" inert={!open}>
          {children}
        </div>
      </div>
    </aside>
  )
}
