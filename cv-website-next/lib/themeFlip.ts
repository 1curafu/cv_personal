import { flushSync } from 'react-dom'

type DocWithVT = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
}

let running: { finish: () => void; finished: Promise<void> } | null = null

/**
 * Switch to the other theme with a circular reveal expanding from (x, y) (PLAN phase 6.4).
 * Mutates `<html>` and `.desk.night` synchronously inside `startViewTransition` so the
 * new-state snapshot captures the exact target palette rather than racing `next-themes`'s
 * passive `useEffect`. Falls back to an instant switch under reduced motion.
 */
export function flipTheme(setTheme: (t: string) => void, x: number, y: number) {
  // read from the page, not from a render that a quick second pull would find out of date
  const next = document.documentElement.classList.contains('light') ? 'dark' : 'light'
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
  if (running) {
    // One reveal at a time: finish this one first. Never cut it with skipTransition() or by
    // starting another on top, that crashes the tab in Chrome.
    running.finish()
    void running.finished.then(() => flipTheme(setTheme, x, y))
    return
  }
  const root = document.documentElement
  root.classList.add('theme-flipping')
  const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const vt = doc.startViewTransition(apply)
  let reveal: Animation | null = null
  const finish = () => reveal?.finish()
  // While the light spreads the browser gives every click to <html>: finish early, pass it on.
  const pass = (e: MouseEvent) => {
    if (e.target !== root) return
    finish()
    void finished.then(() => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('a[href], button, [data-open]')?.click())
  }
  const finished = vt.finished
    .catch(() => {})
    .then(() => {
      running = null
      document.removeEventListener('click', pass, true)
      root.classList.remove('theme-flipping')
    })
  running = { finish, finished }
  document.addEventListener('click', pass, true)
  vt.ready
    .then(() => {
      reveal = root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
        { duration: 800, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {})
}
