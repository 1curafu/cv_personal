import { notFound } from 'next/navigation'
import Header from '@/components/site/Header'
import Soon from '@/components/site/Soon'
import { getDictionary, isLocale } from '@/i18n'
import { plain } from '@/components/ui/Rich'

/** The plain typographic CV and the PDF (phase 3). */
export default async function Page({ params }: PageProps<'/[lang]/cv'>) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const t = await getDictionary(lang)
  return (
    <>
      <Header lang={lang} t={t} />
      <Soon lang={lang} t={t} title={plain(t.cv.h)} />
    </>
  )
}
