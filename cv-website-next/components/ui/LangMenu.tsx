'use client'

import gsap from 'gsap'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { LANG_COOKIE, localeNames, locales, swapLocale, type Locale } from '@/i18n/locales'
import { saveScroll } from '@/lib/keepScroll'
import { snd } from '@/lib/sound'

type How = 'key' | 'pointer'

/** Focus without scrolling; the ring only shows for keyboard use. */
function focusEl(el: HTMLElement | null | undefined, how: How) {
  el?.focus({ preventScroll: true, focusVisible: how === 'key' } as FocusOptions)
}

/** Remembers the pick for a year, so `/` opens in this language next time. */
function remember(l: Locale) {
  document.cookie = `${LANG_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`
}

/**
 * The language switch (SPEC 2.2): `EN ⌄` in the header drops a pinned paper card with the
 * four languages by their own names. Keyboard: arrows, Home, End, Esc; Tab closes it.
 * Picking a language keeps the page and remembers the choice in a cookie.
 */
export default function LangMenu({ current, label }: { current: Locale; label: string }) {
  const [open, setOpen] = useState(false)
  const how = useRef<How>('pointer')
  const closing = useRef(false)
  const wrap = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const items = useRef<(HTMLButtonElement | null)[]>([])
  const menuId = useId()
  const pathname = usePathname()
  const router = useRouter()

  const close = useCallback((returnFocus: How | false) => {
    if (closing.current) return
    const el = card.current
    const finish = () => {
      closing.current = false
      setOpen(false)
      if (returnFocus) focusEl(btn.current, returnFocus)
    }
    const instant = typeof matchMedia === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!el || instant) return finish()
    closing.current = true
    gsap.killTweensOf(el)
    gsap.to(el, { opacity: 0, y: -8, rotation: -3, duration: 0.2, ease: 'power2.in', onComplete: finish })
  }, [])

  // Keep `body.lm-open` synced so `<header>` rises above `.cord` while the menu is open (SPEC 11.6).
  useEffect(() => {
    document.body.classList.toggle('lm-open', open)
    return () => {
      document.body.classList.remove('lm-open')
    }
  }, [open])

  // On open, play the pinned paper-tag drop animation (`index.html` line 1968) and focus the current language.
  useEffect(() => {
    if (!open) return
    closing.current = false
    snd.touch(0.4)
    const el = card.current
    const instant = typeof matchMedia === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches
    if (el && !instant) {
      gsap.fromTo(el, { opacity: 0, y: -10, rotation: -4, scaleY: 0.7 }, { opacity: 1, y: 0, rotation: -1.2, scaleY: 1, duration: 0.45, ease: 'back.out(1.6)' })
    }
    const i = Math.max(0, locales.indexOf(current))
    const t = setTimeout(() => focusEl(items.current[i], how.current), 30)
    return () => clearTimeout(t)
  }, [open, current])

  // A press anywhere else closes it.
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open, close])

  const pick = (l: Locale, via: How) => {
    remember(l)
    snd.thud(0.2)
    if (l === current) {
      close(via)
      return
    }
    setOpen(false)
    if (via) focusEl(btn.current, via)
    const nextPath = swapLocale(pathname || '/', l)
    const suffix = typeof window !== 'undefined' ? window.location.search + window.location.hash : ''
    window.dispatchEvent(new CustomEvent('atelier:before-leave', { detail: { kind: 'lang' } }))
    saveScroll(nextPath)
    router.push(`${nextPath}${suffix}`, { scroll: false })
  }

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = items.current.filter(Boolean) as HTMLButtonElement[]
    const i = list.indexOf(document.activeElement as HTMLButtonElement)
    const go = (n: number) => {
      e.preventDefault()
      focusEl(list[(n + list.length) % list.length], 'key')
    }
    if (e.key === 'ArrowDown') go(i + 1)
    else if (e.key === 'ArrowUp') go(i - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(list.length - 1)
    else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close('key')
    } else if (e.key === 'Tab') close(false)
  }

  return (
    <div ref={wrap} className="relative">
      <button
        ref={btn}
        type="button"
        className="lm-btn"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${current.toUpperCase()} — ${label}: ${localeNames[current]}`}
        onClick={e => {
          how.current = e.detail === 0 ? 'key' : 'pointer'
          if (open) close(how.current)
          else setOpen(true)
        }}
        onKeyDown={e => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault()
            how.current = 'key'
            setOpen(true)
          }
        }}
      >
        <span>{current.toUpperCase()}</span>
        <svg viewBox="0 0 9 6" aria-hidden="true">
          <path d="M1 1l3.5 3.5L8 1" />
        </svg>
      </button>
      {open && (
        <div ref={card} id={menuId} role="menu" aria-label={label} className="lm-card" onKeyDown={onMenuKey}>
          <span className="pin" aria-hidden="true" />
          {locales.map((l, i) => (
            <button
              key={l}
              ref={el => {
                items.current[i] = el
              }}
              type="button"
              role="menuitemradio"
              aria-checked={l === current}
              lang={l === 'ua' ? 'uk' : l}
              tabIndex={-1}
              onClick={e => pick(l, e.detail === 0 ? 'key' : 'pointer')}
            >
              <b>{localeNames[l]}</b>
              <small aria-hidden="true">{l.toUpperCase()}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
