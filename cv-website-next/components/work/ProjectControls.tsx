'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import ThreadLink from '@/components/ui/ThreadLink'
import { useToast } from '@/components/ui/Toast'
import { captureReverseFlip, WORK_STEP_KEY } from '@/lib/deskState'
import { isWorkFromSimple } from './ProjectBack'

/**
 * Copy-link button + keyboard navigation (`Esc` back, `←` / `→` prev/next project)
 * matching `index.html` lines 2055, 2109–2113 & 2206–2210.
 */
export default function ProjectControls({
  lang,
  slug,
  prevHref,
  nextHref,
  copiedLabel,
}: {
  lang: string
  slug: string
  prevHref: string
  nextHref: string
  copiedLabel: string
}) {
  const router = useRouter()
  const toast = useToast()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.defaultPrevented || document.fullscreenElement || document.querySelector('.pj-lightbox[open]') || t?.closest('input, textarea, select, video, dialog, [role="menu"]') || document.body.classList.contains('lm-open')) return
      if (e.key === 'Escape') {
        e.preventDefault()
        const toSimple = isWorkFromSimple()
        if (!toSimple) captureReverseFlip(slug)
        router.push(toSimple ? `/${lang}/simple#ch2` : `/${lang}#desk`)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        try {
          sessionStorage.setItem(WORK_STEP_KEY, String(Date.now()))
        } catch {}
        router.push(prevHref)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        try {
          sessionStorage.setItem(WORK_STEP_KEY, String(Date.now()))
        } catch {}
        router.push(nextHref)
      }
    }
    const onStepClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('.pj-nav a')
      if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      try {
        sessionStorage.setItem(WORK_STEP_KEY, String(Date.now()))
      } catch {}
    }
    addEventListener('keydown', onKey)
    document.addEventListener('click', onStepClick)
    return () => {
      removeEventListener('keydown', onKey)
      document.removeEventListener('click', onStepClick)
    }
  }, [lang, nextHref, prevHref, router, slug])

  const copy = () => {
    const url = window.location.href
    const ok = () => toast(copiedLabel)
    const fallback = () => toast(url, 4000)
    try {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(ok, fallback)
      } else {
        fallback()
      }
    } catch {
      fallback()
    }
  }

  return (
    <ThreadLink onClick={copy} dir="copy" className="pj-link">
      /{lang}/work/{slug}
    </ThreadLink>
  )
}
