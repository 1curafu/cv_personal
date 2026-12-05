'use client'

import IconButton from '@/components/ui/IconButton'

/** ↺ in the header: scroll back to the title card, and the story plays again. */
export default function ReplayButton({ label }: { label: string }) {
  return (
    <IconButton
      label={label}
      onClick={() => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
    >
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        <path d="M4.6 10.4a5.6 5.6 0 1 0 1.8-4.3" />
        <path d="M5.8 2.6l.6 3.6 3.6-.6" />
      </svg>
    </IconButton>
  )
}
