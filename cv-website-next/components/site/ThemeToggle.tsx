'use client'

import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'
import IconButton from '@/components/ui/IconButton'
import { snd } from '@/lib/sound'
import { flipTheme } from '@/lib/themeFlip'

/** Lights on and off. The desk later swaps this for the lamp cord; the header keeps it on phones. */
export default function ThemeToggle({ labels }: { labels: { on: string; off: string } }) {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  // next-themes only knows the theme after hydration; render a stable label until then.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])
  const dark = !mounted || resolvedTheme !== 'light'
  return (
    <IconButton
      label={dark ? labels.on : labels.off}
      onClick={e => {
        const r = e.currentTarget.getBoundingClientRect()
        snd.click()
        flipTheme(dark ? 'light' : 'dark', setTheme, r.left + r.width / 2, r.top + r.height / 2)
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        {/* a hanging lamp: shade, bulb and, when lit, three rays */}
        <path d="M12 2v4M6.5 13a5.5 5.5 0 0 1 11 0z" />
        <path d="M10.5 15.5a1.5 1.5 0 0 0 3 0" />
        {!dark && <path d="M12 19v2M7 18l-1.3 1.3M17 18l1.3 1.3" />}
      </svg>
    </IconButton>
  )
}
