import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Header from '@/components/site/Header'
import CvSheetClient from '@/components/cv/CvSheetClient'
import { cvDoc } from '@/content/cvDoc'
import { person } from '@/content/cv'
import { getDictionary, htmlLang, isLocale, locales } from '@/i18n'
import '@/components/cv/cv.css'

export async function generateMetadata({ params }: PageProps<'/[lang]/cv'>): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const t = await getDictionary(lang)
  return {
    title: `${person.name} · ${t.cvdoc.ui.title}`,
    description: t.cvdoc.summary,
    alternates: {
      canonical: `/${lang}/cv`,
      languages: Object.fromEntries(locales.map(l => [htmlLang(l), `/${l}/cv`])),
    },
  }
}

/** The plain typographic CV (SPEC 9): the same facts as the desk, on one sheet, with PDF and print. */
export default async function Page({ params }: PageProps<'/[lang]/cv'>) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const t = await getDictionary(lang)
  const doc = cvDoc(t)
  const { title: _t, ...labels } = t.cvdoc.ui
  void _t
  return (
    <>
      <Header lang={lang} t={t} homeHref={`/${lang}#desk`} />
      <main className="pl-page" id="main">
        <CvSheetClient
          lang={lang}
          baseDoc={doc}
          backHref={`/${lang}#desk`}
          labels={labels}
          tailorLabels={{
            th: t.cv.th,
            tl: t.cv.tl,
            tph: t.cv.tph,
            tb: t.cv.tb,
            wait: t.desk.askWait,
            fail: t.desk.askFail,
          }}
        />
      </main>
    </>
  )
}
