import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Header from '@/components/site/Header'
import { ART } from '@/components/simple/drawings'
import Rich from '@/components/ui/Rich'
import ThreadLink from '@/components/ui/ThreadLink'
import ProjectBack from '@/components/work/ProjectBack'
import ProjectControls from '@/components/work/ProjectControls'
import ProjectFlip from '@/components/work/ProjectFlip'
import { fitcheck, projects } from '@/content/cv'
import { getDictionary, htmlLang, isLocale, localeNames, locales } from '@/i18n'
import '@/components/work/work.css'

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
      languages: {
        ...Object.fromEntries(locales.map(l => [htmlLang(l), `/${l}/work/${slug}`])),
        'x-default': `/en/work/${slug}`,
      },
    },
  }
}

const ROMAN = ['i', 'ii', 'iii', 'iv']

/** Set everything after the first word in italic terracotta. */
function splitName(name: string): [string, string] {
  const idx = name.indexOf(' ')
  return idx < 0 ? [name, ''] : [name.slice(0, idx), name.slice(idx + 1)]
}

/**
 * Project page (SPEC 4): exact port of the prototype's `.pj` garment-spec layout
 * (`index.html` lines 567–593 & 2045–2064). Opened from a polaroid on the desk (with FLIP)
 * or from a hanger on `/[lang]/simple`.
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
  const [firstWord, restWords] = splitName(p.name)
  const prevHref = `/${lang}/work/${prev.slug}`
  const nextHref = `/${lang}/work/${next.slug}`

  return (
    <>
      <Header lang={lang} t={t} homeHref={`/${lang}#desk`} />
      <main className="pj-page" id="main">
        <header className="pj-top">
          <div className="pj-back">
            <ProjectBack lang={lang} slug={p.slug} deskLabel={t.pj.back} simpleLabel={t.mag.case.back} />
          </div>
          <span className="pj-no">
            {t.pj.no} 0{i + 2}
          </span>
          <ProjectControls lang={lang} slug={p.slug} prevHref={prevHref} nextHref={nextHref} copiedLabel={t.pj.copied} />
        </header>

        <h1 className="pj-t">
          {firstWord}
          {restWords && <> <em>{restWords}</em></>}
        </h1>

        <div className="pj-grid">
          <div className="pj-side">
            <dl className="pj-spec">
              <div>
                <dt>{t.pj.year}</dt>
                <dd>{p.year}</dd>
              </div>
              <div>
                <dt>{t.pj.made}</dt>
                <dd>
                  <Rich text={madeFor} />
                </dd>
              </div>
              <div>
                <dt>{t.pj.stack}</dt>
                <dd>{p.stack.join(' · ')}</dd>
              </div>
              <div>
                <dt>{t.pj.status}</dt>
                <dd>{t.pj[p.status]}</dd>
              </div>
            </dl>
            <p className="pj-acts">
              {p.code && <ThreadLink href={p.code}>{t.pj.src}</ThreadLink>}
              {p.slug === 'fitcheck-model' && <ThreadLink href={fitcheck.site}>{t.fc.open}</ThreadLink>}
              {p.slug === 'zurich-invite' && <ThreadLink dir="external" href="/work/zurich-invite-credits.txt" target="_blank" rel="noopener noreferrer">{t.pj.credits}</ThreadLink>}
            </p>
          </div>

          <figure className="pj-art">
            {p.slug === 'zurich-invite' ? (
              <video
                data-flip-art=""
                className="pj-img"
                aria-label={t.pj.video}
                controls
                playsInline
                preload="none"
                poster="/work/zurich-invite.webp"
                src="/work/zurich-invite.mp4"
              >
                {locales.map(l => (
                  <track
                    key={l}
                    kind="captions"
                    src={`/work/zurich-invite-${htmlLang(l)}.vtt`}
                    srcLang={htmlLang(l)}
                    label={localeNames[l]}
                    default={lang === l && l !== 'ru'}
                  />
                ))}
                <a href="/work/zurich-invite.mp4">{t.pj.video}</a>
              </video>
            ) : (
              <div
                data-flip-art=""
                className="pj-img"
                role="img"
                aria-label={p.name}
                dangerouslySetInnerHTML={{ __html: ART[p.slug] }}
              />
            )}
            <figcaption>
              {t.pj.plate} {ROMAN[i].toUpperCase()} · {p.name}, {p.year}
            </figcaption>
          </figure>

          <p className="pj-lead">{t.projectsLong[i]}</p>

          <ol className="pj-pts">
            {points.map((pt, k) => (
              <li key={pt}>
                <em>{ROMAN[k]}.</em>
                <span>{pt}</span>
              </li>
            ))}
          </ol>
        </div>

        <nav className="pj-nav" aria-label={t.pj.more}>
          <Link href={prevHref}>
            <small>{t.pj.prev}</small>
            <b>{prev.name}</b>
          </Link>
          <Link href={nextHref}>
            <small>{t.pj.next}</small>
            <b>{next.name}</b>
          </Link>
        </nav>

        <ProjectFlip slug={p.slug} />
      </main>
    </>
  )
}
