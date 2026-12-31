'use client'

import { useEffect, useSyncExternalStore } from 'react'
import ThreadLink from '@/components/ui/ThreadLink'
import { defaultLocale, htmlLang, isLocale, type Locale } from '@/i18n/locales'

const COPY: Record<Locale, { title: string; sub: string; desk: string; simple: string }> = {
  en: {
    title: 'Not on this desk.',
    sub: 'The page you looked for moved or was never sewn.',
    desk: 'Back to the desk',
    simple: 'Open the simple version',
  },
  de: {
    title: 'Nicht auf diesem Tisch.',
    sub: 'Die gesuchte Seite ist umgezogen oder wurde nie genäht.',
    desk: 'Zurück zum Tisch',
    simple: 'Einfache Version öffnen',
  },
  ru: {
    title: 'На этом столе этого нет.',
    sub: 'Страница, которую ты искал, переехала или её здесь не было.',
    desk: 'Назад к столу',
    simple: 'Открыть простую версию',
  },
  ua: {
    title: 'На цьому столі цього немає.',
    sub: 'Сторінка, яку ти шукав, переїхала або її тут не було.',
    desk: 'Назад до столу',
    simple: 'Відкрити просту версію',
  },
}

const subscribe = () => () => {}
function readLocale(): Locale {
  if (typeof window === 'undefined') return defaultLocale
  const seg = window.location.pathname.split('/')[1]
  return isLocale(seg) ? seg : defaultLocale
}

/** Atelier-styled localized 404 body shared by `app/global-not-found.tsx` and `app/[lang]/not-found.tsx`. */
export default function NotFoundView() {
  const lang = useSyncExternalStore(subscribe, readLocale, () => defaultLocale)
  const c = COPY[lang]

  useEffect(() => {
    document.documentElement.lang = htmlLang(lang)
    try {
      const saved = localStorage.getItem('theme')
      if (saved === 'light') document.documentElement.classList.add('light')
    } catch {}
  }, [lang])

  return (
    <main id="main" className="grid min-h-dvh place-items-center bg-bg px-6 text-center text-ink">
      <div className="max-w-[52ch]">
        <p className="mb-3 text-[11px] font-bold tracking-[0.22em] text-acc uppercase">404</p>
        <h1 className="font-display text-[clamp(44px,7vw,92px)] leading-[0.94] font-medium tracking-[-0.03em]">
          {c.title}
        </h1>
        <p className="mt-5 text-[15px] text-ink-2">{c.sub}</p>
        <p className="mt-9 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <ThreadLink href={`/${lang}#desk`} dir="back">
            {c.desk}
          </ThreadLink>
          <ThreadLink href={`/${lang}/simple`} dir="internal">
            {c.simple}
          </ThreadLink>
        </p>
      </div>
    </main>
  )
}
