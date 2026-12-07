import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Header from '@/components/site/Header'
import { ART } from '@/components/simple/drawings'
import FactsLine from '@/components/ui/FactsLine'
import Rich from '@/components/ui/Rich'
import ThreadLink from '@/components/ui/ThreadLink'
import ProjectBack from '@/components/work/ProjectBack'
import ProjectFlip from '@/components/work/ProjectFlip'
import { projects } from '@/content/cv'
import { getDictionary, htmlLang, isLocale, locales } from '@/i18n'

export const dynamicParams = false
export const generateStaticParams = () => projects.map(p => ({ slug: p.slug }))

export async function generateMetadata({ params }: PageProps<'/[lang]/work/[slug]'>): Promise<Metadata> {
  const { lang, slug } = await params
  const i = projects.findIndex(p => p.slug === slug)
  if (!isLocale(lang) || i < 0) return {}
  const t = await getDictionary(lang)
  return {
    title: projects[i].name,
    description: t.short[i],
    alternates: {
      canonical: `/${lang}/work/${slug}`,
      languages: Object.fromEntries(locales.map(l => [htmlLang(l), `/${l}/work/${slug}`])),
    },
  }
}

const two = (n: number) => String(n).padStart(2, '0')

/**
 * A project page with its own link (SPEC 4). Opened from a hanger in the magazine or,
 * later, from a polaroid on the desk. Previous and next keep the reader in the collection.
 */
export default async function ProjectPage({ params }: PageProps<'/[lang]/work/[slug]'>) {
  const { lang, slug } = await params
  const i = projects.findIndex(p => p.slug === slug)
  if (!isLocale(lang) || i < 0) notFound()
  const t = await getDictionary(lang)
  const p = projects[i]
  const prev = projects[(i + projects.length - 1) % projects.length]
  const next = projects[(i + 1) % projects.length]
  const [madeFor, points] = t.pjx[i] as [string, string[]]
  const c = t.mag.case

  return (
    <>
      <Header lang={lang} t={t} homeHref={`/${lang}#desk`} />
      <main className="mx-auto w-[min(1240px,calc(100%-40px))] pt-28 pb-24">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-ink-2">
            {c.piece} {two(i + 1)} {c.of} {two(projects.length)}
          </p>
          <ProjectBack lang={lang} deskLabel={t.simple.back} simpleLabel={c.back} />
        </div>

        <p className="mt-10 text-[11px] font-extrabold uppercase tracking-[0.2em] text-acc">
          {p.year} · {p.stack.join(' · ')}
        </p>
        <h1 className="mt-3 font-display text-[clamp(48px,8vw,120px)] font-medium leading-[0.92] tracking-[-0.02em]">
          {p.name}
        </h1>

        <div
          data-flip-art=""
          className="mt-10 aspect-[4/3] overflow-hidden rounded-[22px] sm:aspect-[16/8] [&_svg]:block [&_svg]:h-full [&_svg]:w-full"
          role="img"
          aria-label={p.name}
          dangerouslySetInnerHTML={{ __html: ART[p.slug] }}
        />

        <div className="mt-12 grid gap-10 border-t border-line pt-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <section>
            <h2 className="font-display text-[26px] font-semibold italic">{c.project}</h2>
            <p className="mt-3 max-w-[60ch] text-ink-2">{t.projectsLong[i]}</p>
            <p className="mt-6 text-[11px] font-extrabold uppercase tracking-[0.2em] text-ink-2">{t.pj.made}</p>
            <p className="mt-1 font-display text-2xl">
              <Rich text={madeFor} />
            </p>
            <ul className="mt-4 grid gap-2">
              {points.map(pt => (
                <li key={pt} className="flex gap-3 text-ink-2">
                  <span className="text-acc" aria-hidden="true">
                    —
                  </span>
                  {pt}
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="font-display text-[26px] font-semibold italic">{c.stack}</h2>
            <div className="mt-4">
              <FactsLine items={p.stack} />
            </div>
          </section>
          <section>
            <h2 className="font-display text-[26px] font-semibold italic">{c.links}</h2>
            <div className="mt-2 grid justify-items-start">
              <ThreadLink href={p.live}>{c.live}</ThreadLink>
              <ThreadLink href={p.code}>{c.code}</ThreadLink>
            </div>
          </section>
        </div>

        <nav className="mt-16 grid grid-cols-2 gap-6 border-t border-line pt-8" aria-label={t.pj.more}>
          <Link href={`/${lang}/work/${prev.slug}`} className="group grid gap-1 no-underline">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-ink-2">← {c.prev}</span>
            <span className="font-display text-[clamp(26px,3.4vw,44px)] leading-none transition-[padding] duration-300 group-hover:pl-2 group-hover:italic">
              {prev.name}
            </span>
          </Link>
          <Link href={`/${lang}/work/${next.slug}`} className="group grid justify-items-end gap-1 text-right no-underline">
            <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-ink-2">{c.next} →</span>
            <span className="font-display text-[clamp(26px,3.4vw,44px)] leading-none transition-[padding] duration-300 group-hover:pr-2 group-hover:italic">
              {next.name}
            </span>
          </Link>
        </nav>
        <ProjectFlip slug={p.slug} />
      </main>
    </>
  )
}
