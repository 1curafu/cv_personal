import type { ReactNode } from 'react'

/** Small facts in one line, split by hairlines. Replaces every chip and pill. */
export default function FactsLine({ items, className }: { items: ReactNode[]; className?: string }) {
  return (
    <ul className={['facts', className].filter(Boolean).join(' ')}>
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  )
}
