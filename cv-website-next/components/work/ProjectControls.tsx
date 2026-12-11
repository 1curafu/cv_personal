'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import ThreadLink from '@/components/ui/ThreadLink'
import { useToast } from '@/components/ui/Toast'
import { FROM_KEY } from './ProjectBack'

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
      if (t?.closest('input, textarea, select, [role="menu"]')) return
      if (e.key === 'Escape') {
        e.preventDefault()
        let toSimple = false
        try {
          toSimple = sessionStorage.getItem(FROM_KEY) === 'simple'
        } catch {}
        router.push(toSimple ? `/${lang}/simple#ch2` : `/${lang}#desk`)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        router.push(prevHref)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        router.push(nextHref)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [lang, nextHref, prevHref, router])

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
