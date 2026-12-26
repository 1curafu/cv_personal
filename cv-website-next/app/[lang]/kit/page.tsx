import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Header from '@/components/site/Header'
import FactsLine from '@/components/ui/FactsLine'
import Rich from '@/components/ui/Rich'
import ThreadLink from '@/components/ui/ThreadLink'
import { fitcheck, person } from '@/content/cv'
import { getDictionary, isLocale } from '@/i18n'
import ToastDemo from './ToastDemo'

export const metadata: Metadata = { title: 'UI kit', robots: { index: false } }

/** Every UI piece on one page, for review and for the e2e tests. Not linked from the site. */
export default async function Kit({ params }: PageProps<'/[lang]/kit'>) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const t = await getDictionary(lang)
  const [kicker, title, facts] = t.fc.tag
  return (
    <>
      <Header lang={lang} t={t} homeHref={`/${lang}#desk`} />
      <main id="main" className="mx-auto grid w-[min(980px,calc(100%-40px))] gap-16 pt-32 pb-24">
        <section className="grid gap-5">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.26em] text-acc">{kicker}</p>
          <h1 className="font-display text-[clamp(40px,6vw,76px)] font-medium leading-[0.95]">
            <Rich text={t.fc.h} />
          </h1>
          <p className="max-w-[56ch] text-ink-2">{t.fc.p}</p>
          <FactsLine items={facts.split(' · ')} />
          <div>
            <ThreadLink feature href={fitcheck.site}>
              {t.fc.open}
            </ThreadLink>
          </div>
        </section>

        <section className="grid gap-4">
          <h2 className="font-display text-4xl font-medium">
            <Rich text={title} />
          </h2>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <ThreadLink href={fitcheck.appStore}>{t.fc.store}</ThreadLink>
            <ThreadLink href={`/${lang}/cv`}>{t.cv.plain}</ThreadLink>
            <ThreadLink href={`/${lang}/cv`} dir="download">
              {t.cv.pdf}
            </ThreadLink>
            <ThreadLink href={`mailto:${person.email}`}>{t.cv.write}</ThreadLink>
            <ToastDemo label={t.pj.copied} message={t.ui.copied} />
            <ThreadLink disabled>{t.ask.btn}</ThreadLink>
          </div>
        </section>
      </main>
    </>
  )
}
