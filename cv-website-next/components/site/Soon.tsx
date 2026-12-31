import ThreadLink from '@/components/ui/ThreadLink'
import type { Dict, Locale } from '@/i18n'

/** Placeholder for a route whose phase is not built yet (see redesign/PLAN.md). */
export default function Soon({ lang, t, title }: { lang: Locale; t: Dict; title: string }) {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="font-display text-[clamp(40px,6vw,88px)] font-medium leading-none">{title}</h1>
        <p className="mt-6 text-ink-2">{t.ui.soon}</p>
        <p className="mt-8">
          <ThreadLink href={`/${lang}`}>{t.simple.back}</ThreadLink>
        </p>
      </div>
    </main>
  )
}
