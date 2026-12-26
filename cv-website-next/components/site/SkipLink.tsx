'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Locale } from '@/i18n/locales'

/**
 * Context-aware skip link: on the Atelier desk (`/[lang]`) it skips straight to the
 * simple version (SPEC 10); on reading pages (`/simple`, `/cv`, `/work/[slug]`) it skips
 * straight to `#main`.
 */
export default function SkipLink({
  lang,
  simpleLabel,
  mainLabel,
}: {
  lang: Locale
  simpleLabel: string
  mainLabel: string
}) {
  const pathname = usePathname()
  const onAtelier = pathname === `/${lang}` || pathname === `/${lang}/`
  if (onAtelier) {
    return (
      <Link href={`/${lang}/simple`} className="skip thread">
        <span>{simpleLabel}</span>
        <span className="arrow" aria-hidden="true">
          →
        </span>
      </Link>
    )
  }
  return (
    <a href="#main" className="skip thread">
      <span>{mainLabel}</span>
      <span className="arrow" aria-hidden="true">
        ↓
      </span>
    </a>
  )
}
