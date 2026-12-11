'use client'

import gsap from 'gsap'
import { useEffect } from 'react'

export type FlipState = {
  slug: string
  left: number
  top: number
  width: number
  height: number
  rotation: number
  t: number
}

export const FLIP_KEY = 'atelier-flip'

/**
 * FLIP landing animation when a project page is opened from a polaroid on the desk
 * (SPEC 4, mockup lines 2068–2084). Direct loads render immediately with SSR.
 */
export default function ProjectFlip({ slug }: { slug: string }) {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raw: string | null = null
    try {
      raw = sessionStorage.getItem(FLIP_KEY)
      sessionStorage.removeItem(FLIP_KEY)
    } catch {
      return
    }
    if (!raw) return
    let src: FlipState
    try {
      src = JSON.parse(raw) as FlipState
    } catch {
      return
    }
    if (src.slug !== slug || Date.now() - src.t > 2500) return

    const art = document.querySelector<HTMLElement>('[data-flip-art]')
    if (!art) return
    const tgt = art.getBoundingClientRect()
    if (tgt.width < 24) return

    const clone = document.createElement('div')
    clone.innerHTML = art.innerHTML
    Object.assign(clone.style, {
      position: 'fixed',
      left: '0px',
      top: '0px',
      zIndex: '120',
      pointerEvents: 'none',
      overflow: 'hidden',
      borderRadius: '3px',
      background: '#1a1714',
      transformOrigin: 'center center',
    })
    const svg = clone.querySelector('svg')
    if (svg) Object.assign(svg.style, { display: 'block', width: '100%', height: '100%' })
    document.body.appendChild(clone)

    gsap.set(art, { opacity: 0 })
    gsap.set(clone, { x: src.left, y: src.top, width: src.width, height: src.height, rotation: src.rotation })

    const rest = document.querySelectorAll('.pj-t, .pj-side, .pj-art figcaption, .pj-lead, .pj-pts, .pj-nav, .pj-top')
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(art, { opacity: 1 })
        clone.remove()
      },
    })
    tl.to(clone, { x: tgt.left, y: tgt.top, width: tgt.width, height: tgt.height, rotation: 0, duration: 0.9, ease: 'expo.inOut' }, 0)
    tl.from(rest, { opacity: 0, y: 28, stagger: 0.06, duration: 0.5, ease: 'expo.out' }, 0.35)

    return () => {
      tl.kill()
      clone.remove()
      gsap.set(art, { opacity: 1 })
    }
  }, [slug])

  return null
}
