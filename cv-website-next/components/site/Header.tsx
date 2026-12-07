import Link from 'next/link'
import type { ReactNode } from 'react'
import IconButton from '@/components/ui/IconButton'
import LangMenu from '@/components/ui/LangMenu'
import SoundToggle from '@/components/site/SoundToggle'
import ThemeToggle from '@/components/site/ThemeToggle'
import type { Dict, Locale } from '@/i18n'

/**
 * Brand on the left; language, lights and the simple version on the right.
 * A soft band of the page colour keeps text from showing through while scrolling.
 */
export default function Header({ lang, t, extra, simple = true, theme = true, homeHref }: { lang: Locale; t: Dict; extra?: ReactNode; simple?: boolean; theme?: boolean; homeHref?: string }) {
  return (
    <header className="fixed inset-x-0 top-0 z-90 flex h-16 items-center justify-between px-4 before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-bottom-6 before:-z-10 before:bg-linear-to-b before:from-bg before:from-55% before:to-transparent before:content-[''] sm:px-7">
      <Link href={homeHref ?? `/${lang}`} aria-label={t.ui.home} className="font-display text-[22px] leading-none whitespace-nowrap text-ink no-underline">
        Atelier <em>Khimich</em>
      </Link>
      <nav className="flex items-center gap-1">
        {extra}
        <LangMenu current={lang} label={t.tip.lang} />
        <SoundToggle labels={{ on: t.tip.on, off: t.tip.off }} />
        {theme && <ThemeToggle labels={{ on: t.ui.lightsOn, off: t.ui.lightsOff }} />}
        {simple && (
        <IconButton label={t.tip.simple} href={`/${lang}/simple`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            {/* a folded magazine page */}
            <path d="M6 3h9l3 3v15H6z" />
            <path d="M9 9h6M9 12.5h6M9 16h4" />
          </svg>
        </IconButton>
        )}
      </nav>
    </header>
  )
}
