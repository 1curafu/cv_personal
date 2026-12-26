'use client'

import gsap from 'gsap'
import { useEffect } from 'react'
import { WORK_STEP_KEY } from '@/lib/deskState'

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
 * FLIP landing animation when opened from a desk polaroid or magazine hanger
 * (SPEC 4, mockup lines 2068–2084), plus staggered entrance when stepping between
 * projects with Prev/Next or ←/→ (mockup line 2075). Direct loads render immediately with SSR.
 */
export default function ProjectFlip({ slug }: { slug: string }) {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raw: string | null = null
    let stepped = false
    try {
      raw = sessionStorage.getItem(FLIP_KEY)
      sessionStorage.removeItem(FLIP_KEY)
      const st = Number(sessionStorage.getItem(WORK_STEP_KEY) || 0)
      sessionStorage.removeItem(WORK_STEP_KEY)
      stepped = st > 0 && Date.now() - st < 2500
    } catch {
      return
    }

    // Exact prototype stagger order: title -> spec -> caption -> lead -> points -> nav -> top bar last
    const ordered = ['.pj-t', '.pj-side', '.pj-art figcaption', '.pj-lead', '.pj-pts', '.pj-nav', '.pj-top']
      .map(s => document.querySelector<HTMLElement>(s))
      .filter((el): el is HTMLElement => !!el)

    if (!raw) {
      if (!stepped) return
      const targets = [document.querySelector<HTMLElement>('.pj-art'), ...ordered].filter((el): el is HTMLElement => !!el)
      const tw = gsap.from(targets, { opacity: 0, y: 24, stagger: 0.05, duration: 0.5, ease: 'expo.out' })
      return () => {
        tw.kill()
        gsap.set(targets, { clearProps: 'opacity,transform' })
      }
    }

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
    // Fly the poster, never a second player or its tracks.
    if (art instanceof HTMLVideoElement) {
      clone.style.backgroundImage = `url("${art.poster}")`
      clone.style.backgroundSize = 'cover'
      clone.style.backgroundPosition = 'center'
    } else {
      clone.innerHTML = art.innerHTML
    }
    Object.assign(clone.style, {
      position: 'fixed',
      left: '0px',
      top: '0px',
      zIndex: '120',
      pointerEvents: 'none',
      overflow: 'hidden',
      borderRadius: '3px',
      backgroundColor: '#1a1714',
      transformOrigin: 'center center',
    })
    const svg = clone.querySelector('svg')
    if (svg) Object.assign(svg.style, { display: 'block', width: '100%', height: '100%' })
    document.body.appendChild(clone)

    gsap.set(art, { opacity: 0 })
    gsap.set(clone, { x: src.left, y: src.top, width: src.width, height: src.height, rotation: src.rotation })

    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(art, { opacity: 1 })
        clone.remove()
      },
    })
    tl.to(clone, { x: tgt.left, y: tgt.top, width: tgt.width, height: tgt.height, rotation: 0, duration: 1, ease: 'expo.inOut' }, 0)
    tl.from(ordered, { opacity: 0, y: 28, stagger: 0.06, duration: 0.5, ease: 'expo.out' }, 0.45)

    return () => {
      tl.kill()
      clone.remove()
      gsap.set(art, { opacity: 1 })
    }
  }, [slug])

  return null
}
