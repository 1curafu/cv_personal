'use client'

import gsap from 'gsap'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { snd } from '@/lib/sound'

type Show = (message: string, ms?: number) => void
const ToastContext = createContext<Show>(() => {})

/** `const toast = useToast(); toast('Link copied')` shows a paper slip under the header. */
export const useToast = () => useContext(ToastContext)

/**
 * Paper-slip toast matching the prototype (`index.html` lines 562–565 & 1549–1560):
 * drops from the top pinned by a terracotta dot, drains its progress line, then falls away.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState('')
  const slipRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const show = useCallback<Show>((message, ms = 2800) => {
    setText(message)
    snd.tape()
    const slip = slipRef.current
    const bar = barRef.current
    if (!slip) return
    clearTimeout(timer.current)
    tlRef.current?.kill()
    const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      slip.style.visibility = 'visible'
      slip.style.opacity = '1'
      slip.style.transform = 'none'
      if (bar) bar.style.transform = 'scaleX(0)'
      timer.current = setTimeout(() => {
        slip.style.visibility = 'hidden'
      }, ms)
      return
    }
    const tl = gsap
      .timeline()
      .set(slip, { visibility: 'visible', transformOrigin: '50% 0%' })
      .fromTo(slip, { y: -150, rotation: -10, opacity: 1 }, { y: 0, rotation: -1.4, duration: 0.75, ease: 'back.out(1.4)' })
    if (bar) tl.fromTo(bar, { scaleX: 1 }, { scaleX: 0, duration: ms / 1000, ease: 'none' }, 0.35)
    tl.to(slip, { y: 30, rotation: 8, opacity: 0, duration: 0.45, ease: 'power2.in' }).set(slip, { visibility: 'hidden' })
    tlRef.current = tl
  }, [])

  useEffect(
    () => () => {
      clearTimeout(timer.current)
      tlRef.current?.kill()
    },
    [],
  )

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div ref={slipRef} className="slip" role="status" aria-live="polite">
        <i className="pin" aria-hidden="true" />
        <span>{text}</span>
        <b ref={barRef} className="bar" aria-hidden="true" />
      </div>
    </ToastContext.Provider>
  )
}
