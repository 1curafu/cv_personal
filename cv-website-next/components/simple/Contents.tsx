'use client'

import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CHAPTERS } from './chapters'

type Props = {
  label: string
  close: string
  toc: string[][]
  page: string
  pages: string[]
}

/**
 * "Contents" in the header opens a terracotta page with the chapters (a circle that grows
 * from the corner). Esc or a chapter closes it; the shell stops smooth scrolling meanwhile.
 */
export default function Contents({ label, close, toc, page, pages }: Props) {
  const [open, setOpen] = useState(false)
  const nav = useRef<HTMLElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  // the page lives at the magazine root, beside the header, so it can cover the page under it
  const [host, setHost] = useState<Element | null>(null)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setHost(document.querySelector('.mag')), [])

  useEffect(() => {
    const mag = document.querySelector('.mag')
    mag?.classList.toggle('toc-open', open)
    window.dispatchEvent(new CustomEvent('mag:toc', { detail: open }))
    const el = nav.current
    if (!el) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (open) {
      gsap.killTweensOf(el)
      el.style.visibility = 'visible'
      if (reduce) el.style.clipPath = 'none'
      else {
        gsap
          .timeline()
          .fromTo(el, { clipPath: 'circle(0% at 100% 0%)' }, { clipPath: 'circle(150% at 100% 0%)', duration: 0.9, ease: 'expo.inOut' })
          .fromTo(el.querySelectorAll('a'), { yPercent: 100 }, { yPercent: 0, stagger: 0.06, duration: 0.8, ease: 'expo.out' }, '-=0.45')
      }
      el.querySelector('a')?.focus({ preventScroll: true })
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setOpen(false)
          btn.current?.focus()
        }
      }
      addEventListener('keydown', onKey)
      return () => removeEventListener('keydown', onKey)
    }
    if (el.style.visibility !== 'visible') return
    gsap.killTweensOf(el)
    if (reduce) {
      el.style.visibility = 'hidden'
      return
    }
    gsap.to(el, {
      clipPath: 'circle(0% at 100% 0%)',
      duration: 0.7,
      ease: 'expo.inOut',
      onComplete: () => {
        el.style.visibility = 'hidden'
      },
    })
  }, [open, host])

  return (
    <>
      <button
        ref={btn}
        type="button"
        className="lm-btn"
        aria-expanded={open}
        aria-controls="toc"
        onClick={() => setOpen(o => !o)}
      >
        <span className="max-sm:sr-only">{open ? close : label}</span>
        <svg viewBox="0 0 18 12" aria-hidden="true" className="sm:hidden" style={{ width: 18, height: 12 }}>
          {open ? <path d="M4 1l10 10M14 1L4 11" /> : <path d="M1 1h16M1 6h16M1 11h10" />}
        </svg>
      </button>
      {host &&
        createPortal(
          <nav ref={nav} className="toc" id="toc" aria-label={label} aria-hidden={!open} inert={!open}>
            <ol>
              {toc.map(([name], i) => (
                <li key={i}>
                  <a href={`#${CHAPTERS[i]}`} onClick={() => setOpen(false)}>
                    <span>{String(i + 1).padStart(2, '0')}</span>
                    {name}
                    <span>
                      {page} {pages[i]}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>,
          host,
        )}
    </>
  )
}
