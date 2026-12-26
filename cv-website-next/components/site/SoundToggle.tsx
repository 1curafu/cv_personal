'use client'

import { useSyncExternalStore } from 'react'
import IconButton from '@/components/ui/IconButton'
import { snd } from '@/lib/sound'

/** Sound toggle in the header: four animated equalizer bars (prototype lines 402–408, 780). */
export default function SoundToggle({ labels }: { labels: { on: string; off: string } }) {
  const on = useSyncExternalStore(
    snd.subscribe,
    () => snd.on,
    () => false,
  )

  return (
    <IconButton label={on ? labels.on : labels.off} onClick={() => snd.toggle()} aria-pressed={on}>
      <span className="bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
    </IconButton>
  )
}
