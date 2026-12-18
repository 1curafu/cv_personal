import { flushSync } from 'react-dom'

type DocWithVT = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
}

/**
 * Switch theme with a circular reveal expanding from (x, y) (PLAN phase 6.4).
 * Mutates `<html>` and `.desk.night` synchronously inside `startViewTransition` so the
 * new-state snapshot captures the exact target palette rather than racing `next-themes`'s
 * passive `useEffect`. Falls back to an instant switch under reduced motion.
 */
export function flipTheme(next: 'dark' | 'light', setTheme: (t: string) => void, x: number, y: number) {
  const syncDom = () => {
    const root = document.documentElement
    root.classList.toggle('light', next === 'light')
    root.classList.toggle('dark', next === 'dark')
    root.style.colorScheme = next
    document.querySelector('.desk')?.classList.toggle('night', next !== 'light')
  }
  const apply = () => {
    syncDom()
    flushSync(() => setTheme(next))
  }
  const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const doc = document as DocWithVT
  if (!doc.startViewTransition || reduced) {
    apply()
    return
  }
  const root = document.documentElement
  root.classList.add('theme-flipping')
  const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const vt = doc.startViewTransition(apply)
  vt.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
        { duration: 800, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {})
  vt.finished.finally(() => root.classList.remove('theme-flipping')).catch(() => {})
}
