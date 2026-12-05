/**
 * Keeps the reader's place across a language switch. The new language is a new page, so
 * the story is built again from the top; this remembers where the reader was.
 */
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const KEY = 'atelier-keep-y'

export function saveScroll(to: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ to, y: Math.round(scrollY), at: Date.now() }))
  } catch {}
}

/** The saved place for this page, once; null when there is none or it is stale. */
export function takeScroll(): number | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    sessionStorage.removeItem(KEY)
    const { to, y, at } = JSON.parse(raw) as { to: string; y: number; at: number }
    if (to !== location.pathname || Date.now() - at > 15000 || !(y > 0)) return null
    return y
  } catch {
    return null
  }
}

/**
 * Scrolls to y and holds it there for a moment: the refreshes that follow a new page put
 * the scroll back where they found it. `then` runs after every jump.
 */
export function restoreScroll(y: number, then?: () => void) {
  const go = () => {
    scrollTo({ top: y, behavior: 'instant' })
    ScrollTrigger.update()
    then?.()
  }
  ScrollTrigger.addEventListener('refresh', go)
  gsap.delayedCall(0.8, () => ScrollTrigger.removeEventListener('refresh', go))
  ScrollTrigger.refresh()
  go()
}
