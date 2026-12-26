/**
 * Keeps the reader's place across a language switch. The new language is a new page, so
 * the story is built again from the top; this remembers where the reader was.
 */
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const KEY = 'atelier-keep-y'
let keepTimer: ReturnType<typeof setTimeout> | undefined
let cancelRestore: (() => void) | null = null

export function saveScroll(to: string) {
  try {
    const y = Math.round(scrollY)
    sessionStorage.setItem(KEY, JSON.stringify({ to, y, at: Date.now() }))
    if (y > 0) {
      document.documentElement.dataset.keepScroll = '1'
      clearTimeout(keepTimer)
      keepTimer = setTimeout(() => delete document.documentElement.dataset.keepScroll, 2000)
    }
  } catch {}
}

export function clearKeepScroll() {
  clearTimeout(keepTimer)
  delete document.documentElement.dataset.keepScroll
}

/** Stops any in-flight `restoreScroll` hold (e.g. when leaving the page it belonged to). */
export function cancelRestoreScroll() {
  cancelRestore?.()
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
  cancelRestore?.()
  const path = location.pathname
  let timer: gsap.core.Tween | null = null
  const stop = () => {
    ScrollTrigger.removeEventListener('refresh', go)
    timer?.kill()
    timer = null
    if (cancelRestore === stop) cancelRestore = null
  }
  const go = () => {
    if (location.pathname !== path) {
      stop()
      return
    }
    scrollTo({ top: y, behavior: 'instant' })
    ScrollTrigger.update()
    then?.()
  }
  cancelRestore = stop
  ScrollTrigger.addEventListener('refresh', go)
  timer = gsap.delayedCall(0.8, stop)
  ScrollTrigger.refresh()
  go()
}
