import { flushSync } from 'react-dom'

type DocWithVT = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> }
}

/**
 * Switch theme with a circular reveal expanding from (x, y) (PLAN phase 6.4).
 * Falls back to an instant switch when View Transitions are unsupported or motion is reduced.
 */
export function flipTheme(next: 'dark' | 'light', setTheme: (t: string) => void, x: number, y: number) {
  const apply = () => flushSync(() => setTheme(next))
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const doc = document as DocWithVT
  if (!doc.startViewTransition || reduced) {
    apply()
    return
  }
  const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  doc
    .startViewTransition(apply)
    .ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
        { duration: 800, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {})
}
