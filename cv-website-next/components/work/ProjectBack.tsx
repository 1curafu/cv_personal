'use client'

import { useSyncExternalStore } from 'react'
import ThreadLink from '@/components/ui/ThreadLink'

export const FROM_KEY = 'atelier-work-from'

const subscribe = () => () => {}

function readFromDesk(lang: string): boolean {
  try {
    const v = sessionStorage.getItem(FROM_KEY)
    if (v === 'simple') return false
    if (v === 'desk') return true
    if (document.referrer.includes(`/${lang}/simple`)) return false
  } catch {}
  return true
}

/**
 * Smart back link on `/[lang]/work/[slug]`: returns straight to the live atelier desk
 * when the project was opened from a polaroid, or back to the magazine rail when opened
 * from `/[lang]/simple`.
 */
export default function ProjectBack({
  lang,
  deskLabel,
  simpleLabel,
}: {
  lang: string
  deskLabel: string
  simpleLabel: string
}) {
  const fromDesk = useSyncExternalStore(
    subscribe,
    () => readFromDesk(lang),
    () => true,
  )

  return (
    <ThreadLink href={fromDesk ? `/${lang}#desk` : `/${lang}/simple#ch2`} dir="back">
      {fromDesk ? deskLabel : simpleLabel}
    </ThreadLink>
  )
}
