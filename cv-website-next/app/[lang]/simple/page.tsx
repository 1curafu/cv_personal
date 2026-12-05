import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Header from '@/components/site/Header'
import Contents from '@/components/simple/Contents'
import Magazine from '@/components/simple/Magazine'
import MagazineShell from '@/components/simple/MagazineShell'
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
      languages: Object.fromEntries(locales.map(l => [htmlLang(l), `/${l}/simple`])),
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
        extra={<Contents label={t.mag.contents} close={t.mag.close} toc={t.mag.toc} page={t.mag.page} pages={PAGES} />}
      />
      <Magazine lang={lang} t={t} />
    </MagazineShell>
  )
}
