'use client'

import { useSyncExternalStore } from 'react'
import IconButton from '@/components/ui/IconButton'
import { snd } from '@/lib/sound'

/** Sound toggle in the header: off by default (SPEC 6), loads samples on first click. */
export default function SoundToggle({ labels }: { labels: { on: string; off: string } }) {
  const on = useSyncExternalStore(
    snd.subscribe,
    () => snd.on,
    () => false,
  )

  return (
    <IconButton label={on ? labels.on : labels.off} onClick={() => snd.toggle()} aria-pressed={on}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5L6 9H2v6h4l5 4V5z" />
        {on ? (
          <>
            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
            <path d="M19 5a9.5 9.5 0 0 1 0 14" />
          </>
        ) : (
          <path d="M22 9l-6 6M16 9l6 6" />
        )}
      </svg>
    </IconButton>
  )
}
