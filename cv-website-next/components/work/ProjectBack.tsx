'use client'

import { useSyncExternalStore } from 'react'
import ThreadLink from '@/components/ui/ThreadLink'
import { captureReverseFlip } from '@/lib/deskState'

export const FROM_KEY = 'atelier-work-from'

const subscribe = () => () => {}

/** Unified origin check shared by `ProjectBack` and `ProjectControls` (Esc). */
export function isWorkFromSimple(): boolean {
  try {
    const v = sessionStorage.getItem(FROM_KEY)
    if (v === 'simple') return true
    if (v === 'desk') return false
    if (/\/(en|de|ru|ua)\/simple(\/|$|\?|#)/.test(document.referrer)) return true
  } catch {}
  return false
}

/**
 * Smart back link on `/[lang]/work/[slug]`: returns straight to the live atelier desk
 * (with reverse FLIP) when opened from a polaroid, or back to the magazine rail when opened
 * from `/[lang]/simple`.
 */
export default function ProjectBack({
  lang,
  slug,
  deskLabel,
  simpleLabel,
}: {
  lang: string
  slug: string
  deskLabel: string
  simpleLabel: string
}) {
  const fromSimple = useSyncExternalStore(
    subscribe,
    isWorkFromSimple,
    () => false,
  )

  return (
    <ThreadLink
      href={fromSimple ? `/${lang}/simple#ch2` : `/${lang}#desk`}
      dir="back"
      onClick={() => {
        if (!fromSimple) captureReverseFlip(slug)
      }}
    >
      {fromSimple ? simpleLabel : deskLabel}
    </ThreadLink>
  )
}
