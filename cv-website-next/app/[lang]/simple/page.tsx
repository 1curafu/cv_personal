import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Header from '@/components/site/Header'
import LiveWeather from '@/components/shared/LiveWeather'
import Contents from '@/components/simple/Contents'
import Magazine from '@/components/simple/Magazine'
import MagazineShell from '@/components/simple/MagazineShell'
import IconButton from '@/components/ui/IconButton'
import ThreadLink from '@/components/ui/ThreadLink'
import { PAGES } from '@/components/simple/chapters'
import { getDictionary, isLocale, locales, htmlLang } from '@/i18n'
import '@/components/simple/magazine.css'

export async function generateMetadata({ params }: PageProps<'/[lang]/simple'>): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const t = await getDictionary(lang)
  return {
    title: t.simple.title,
    alternates: {
      canonical: `/${lang}/simple`,
      languages: {
        ...Object.fromEntries(locales.map(l => [htmlLang(l), `/${l}/simple`])),
        'x-default': '/en/simple',
      },
    },
  }
}

/** The simple version: the magazine (SPEC 8). */
export default async function Page({ params }: PageProps<'/[lang]/simple'>) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const t = await getDictionary(lang)
  return (
    <MagazineShell>
      <Header
        lang={lang}
        t={t}
        simple={false}
        homeHref={`/${lang}#desk`}
        extra={
          <>
            <span className="mr-2 hidden sm:inline-flex">
              <ThreadLink href={`/${lang}#desk`} dir="back">
                {t.simple.back}
              </ThreadLink>
            </span>
            <span className="sm:hidden">
              <IconButton label={t.simple.back} href={`/${lang}#desk`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 12H5M11 6l-6 6 6 6" />
                </svg>
              </IconButton>
            </span>
            <Contents label={t.mag.contents} close={t.mag.close} toc={t.mag.toc} page={t.mag.page} pages={PAGES} />
          </>
        }
      />
      <Magazine lang={lang} t={t} />
      <LiveWeather lang={lang} />
    </MagazineShell>
  )
}
