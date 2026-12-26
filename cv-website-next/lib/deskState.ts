'use client'

import { useSyncExternalStore } from 'react'
import type { Tailored } from '@/content/cvDoc'

type AskEntry = { q: string; answer: string; lang: string }

const ASK_KEY = 'atelier-ask-state-v2'
const TAILOR_KEY = 'atelier-tailored-cv-v2'
const DONE_KEY = 'atelier-done-polaroids'
const SNAP_KEY = 'atelier-desk-snap'
export const REVERSE_FLIP_KEY = 'atelier-rflip'
export const WORK_STEP_KEY = 'atelier-work-step'

export type DeskSnapshot = {
  live: boolean
  cam: { x: number; y: number; s: number }
  open: string | null
  printed: boolean
  cutOldCv: boolean
  reason: 'nav' | 'lang'
  /** Left in the middle of the story: how far it was (0 to 1). Only when `live` is false. */
  p?: number
  at: number
}

export type ReverseFlipState = {
  slug: string
  left: number
  top: number
  width: number
  height: number
  t: number
}

const listeners = new Set<() => void>()
const notify = () => listeners.forEach(fn => fn())
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

let askCache: AskEntry | null | undefined
let tailorCache: (Tailored & { lang?: string }) | null | undefined

function readAsk(): AskEntry | null {
  if (askCache !== undefined) return askCache
  try {
    const raw = sessionStorage.getItem(ASK_KEY)
    askCache = raw ? (JSON.parse(raw) as AskEntry) : null
  } catch {
    askCache = null
  }
  return askCache
}

export function saveAskState(entry: AskEntry) {
  askCache = entry
  try {
    sessionStorage.setItem(ASK_KEY, JSON.stringify(entry))
  } catch {}
  notify()
}

export function useSavedAsk(lang: string): AskEntry | null {
  const val = useSyncExternalStore(subscribe, readAsk, () => null)
  return val && val.lang === lang ? val : null
}

function readTailor(): (Tailored & { lang?: string }) | null {
  if (tailorCache !== undefined) return tailorCache
  try {
    const raw = sessionStorage.getItem(TAILOR_KEY)
    tailorCache = raw ? (JSON.parse(raw) as Tailored & { lang?: string }) : null
  } catch {
    tailorCache = null
  }
  return tailorCache
}

export function saveTailoredCv(tailored: Tailored, lang: string) {
  tailorCache = { ...tailored, lang }
  try {
    sessionStorage.setItem(TAILOR_KEY, JSON.stringify(tailorCache))
  } catch {}
  notify()
}

export function useSavedTailored(lang: string): Tailored | null {
  const val = useSyncExternalStore(subscribe, readTailor, () => null)
  return val && (!val.lang || val.lang === lang) ? val : null
}

/** Persist developed polaroids across project-page round trips. */
export function readDonePolaroids(): string[] {
  try {
    const raw = sessionStorage.getItem(DONE_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function markPolaroidDone(slugs: string[]) {
  const cur = new Set(readDonePolaroids())
  for (const s of slugs) {
    cur.add(s)
    document.getElementById(`it-${s}`)?.classList.add('done')
  }
  try {
    sessionStorage.setItem(DONE_KEY, JSON.stringify([...cur]))
  } catch {}
}

/** Save live desk state before navigating away or switching language so returning restores it seamlessly. */
export function saveDeskSnapshot(snap: Omit<DeskSnapshot, 'at'>) {
  try {
    // plain numbers only: GSAP hangs a circular `_gsap` cache on the live camera object
    const { x, y, s } = snap.cam
    sessionStorage.setItem(SNAP_KEY, JSON.stringify({ ...snap, cam: { x, y, s }, at: Date.now() }))
  } catch {}
}

export function clearDeskSnapshot() {
  try {
    sessionStorage.removeItem(SNAP_KEY)
  } catch {}
}

/** Read and consume the saved snapshot once: a desk for 10 minutes, a place in the story for the afternoon. */
export function takeDeskSnapshot(): DeskSnapshot | null {
  try {
    const raw = sessionStorage.getItem(SNAP_KEY)
    if (!raw) return null
    sessionStorage.removeItem(SNAP_KEY)
    const parsed = JSON.parse(raw) as DeskSnapshot
    if (!parsed || (!parsed.live && typeof parsed.p !== 'number')) return null
    return Date.now() - parsed.at > (parsed.live ? 600_000 : 6 * 3_600_000) ? null : parsed
  } catch {
    return null
  }
}

/** Capture the project plate box before leaving `/work/[slug]` so the desk can reverse-FLIP it onto the polaroid. */
export function captureReverseFlip(slug: string) {
  try {
    const art = document.querySelector<HTMLElement>('[data-flip-art]')
    if (!art) return
    const r = art.getBoundingClientRect()
    if (r.width < 24 || r.bottom <= 0 || r.top >= innerHeight) return
    const payload: ReverseFlipState = {
      slug,
      left: r.left,
      top: r.top,
      width: r.width,
      height: r.height,
      t: Date.now(),
    }
    sessionStorage.setItem(REVERSE_FLIP_KEY, JSON.stringify(payload))
  } catch {}
}

export function takeReverseFlip(): ReverseFlipState | null {
  try {
    const raw = sessionStorage.getItem(REVERSE_FLIP_KEY)
    if (!raw) return null
    sessionStorage.removeItem(REVERSE_FLIP_KEY)
    const parsed = JSON.parse(raw) as ReverseFlipState
    if (!parsed || Date.now() - parsed.t > 2500) return null
    return parsed
  } catch {
    return null
  }
}
