import { notFound } from 'next/navigation'
import Header from '@/components/site/Header'
import Soon from '@/components/site/Soon'
import { getDictionary, isLocale } from '@/i18n'

/** The magazine (phase 2). */
export default async function Page({ params }: PageProps<'/[lang]/simple'>) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const t = await getDictionary(lang)
  return (
    <>
      <Header lang={lang} t={t} />
      <Soon lang={lang} t={t} title={t.simple.title} />
    </>
  )
}
