import Link from 'next/link'
import type { ReactNode } from 'react'
import IconButton from '@/components/ui/IconButton'
import LangMenu from '@/components/ui/LangMenu'
import SoundToggle from '@/components/site/SoundToggle'
import ThemeToggle from '@/components/site/ThemeToggle'
import type { Dict, Locale } from '@/i18n'

/**
 * Brand on the left; sound, language, simple version and extra controls on the right.
 * `pointer-events-none` on `<header>` keeps the middle transparent to clicks on the desk
 * (so scissors and items near the top edge remain clickable, matching `index.html` lines 35–36).
 */
export default function Header({
  lang,
  t,
  extra,
  after,
  simple = true,
  theme = true,
  homeHref,
  brandStatic = false,
}: {
  lang: Locale
  t: Dict
  /** Controls placed before Sound / Language (e.g. Back to atelier, Contents on `/simple`). */
  extra?: ReactNode
  /** Controls placed at the far right after Simple (e.g. Replay story on `/[lang]`). */
  after?: ReactNode
  simple?: boolean
  theme?: boolean
  homeHref?: string
  /** On the desk page itself, keep the brand non-navigating so 5 rapid taps trigger the 2022 easter egg cleanly. */
  brandStatic?: boolean
}) {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-90 flex h-16 items-center justify-between px-4 before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-bottom-6 before:-z-10 before:bg-linear-to-b before:from-bg before:from-55% before:to-transparent before:content-[''] sm:px-7">
      {brandStatic ? (
        <span className="brand pointer-events-auto cursor-default select-none font-display text-[22px] leading-none whitespace-nowrap text-ink">
          Atelier <em>Khimich</em>
        </span>
      ) : (
        <Link
          href={homeHref ?? `/${lang}`}
          aria-label={t.ui.home}
          className="brand pointer-events-auto font-display text-[22px] leading-none whitespace-nowrap text-ink no-underline"
        >
          Atelier <em>Khimich</em>
        </Link>
      )}
      <nav className="pointer-events-auto flex items-center gap-1">
        {extra}
        <SoundToggle labels={{ on: t.tip.on, off: t.tip.off }} />
        <LangMenu current={lang} label={t.tip.lang} />
        {theme && <ThemeToggle labels={{ on: t.ui.lightsOn, off: t.ui.lightsOff }} />}
        {simple && (
          <IconButton label={t.tip.simple} href={`/${lang}/simple`}>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 2.5h7l3.5 3.5v11.5h-10.5z" />
              <path d="M12 2.5v3.5h3.5M8 9.5h5M8 12.5h5M8 15.5h3" />
            </svg>
          </IconButton>
        )}
        {after}
      </nav>
    </header>
  )
}
