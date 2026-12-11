'use client'

import { useSyncExternalStore } from 'react'
import type { Tailored } from '@/content/cvDoc'

type AskEntry = { q: string; answer: string; lang: string }

const ASK_KEY = 'atelier-ask-state'
const TAILOR_KEY = 'atelier-tailored-cv'
const DONE_KEY = 'atelier-done-polaroids'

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
