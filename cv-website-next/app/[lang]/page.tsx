import { notFound } from 'next/navigation'
import Header from '@/components/site/Header'
import TitleCard from '@/components/story/TitleCard'
import { getDictionary, isLocale } from '@/i18n'

/** The atelier. Phase 1: header and the title card; the story and the desk come next. */
export default async function Page({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const t = await getDictionary(lang)
  return (
    <>
      <Header lang={lang} t={t} />
      <main>
        <TitleCard t={t} />
      </main>
    </>
  )
}
