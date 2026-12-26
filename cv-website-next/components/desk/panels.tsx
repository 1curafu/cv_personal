import type { ReactNode } from 'react'
import ContactLetter from '@/components/simple/ContactLetter'
import { COMMITS } from '@/components/simple/chapters'
import ThreadLink from '@/components/ui/ThreadLink'
import { plain, rich } from '@/components/ui/Rich'
import { fitcheck, person, projects, skills } from '@/content/cv'
import { cvDoc } from '@/content/cvDoc'
import { localeNames, type Dict, type Locale } from '@/i18n'
import en from '@/i18n/en'
import AskForm from './AskForm'
import CvPanel from './CvPanel'
import LiveCommits from '@/components/shared/LiveCommits'
import type { PanelKey } from './layout'

const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi']

/** A garment spec sheet: label on the left, value on the right, hairlines between. */
function Spec({ rows, sk }: { rows: [ReactNode, ReactNode][]; sk?: boolean }) {
  return (
    <dl className={sk ? 'spec sk' : 'spec'}>
      {rows.map(([k, v], i) => (
        <div key={i}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Stitches out of five. */
function Level({ n, of }: { n: number; of: string }) {
  return (
    <span className="lv" role="img" aria-label={of}>
      {[1, 2, 3, 4, 5].map(i => (
        <i key={i} className={i <= n ? 'on' : ''} />
      ))}
    </span>
  )
}

const Acts = ({ children }: { children: ReactNode }) => <p className="acts">{children}</p>

/**
 * What each desk object opens (SPEC 4), rendered on the server in the visitor's language.
 * The desk shows one at a time on the tracing-paper panel.
 */
export function renderPanels(t: Dict, lang: Locale): Record<PanelKey, ReactNode> {
  const cvSpec = t.cv.spec.map(([k, v], i) => [k, i === 1 ? localeNames[lang] : v] as [string, string])
  return {
    sheet: (
      <>
        <h2>{rich(t.sheet.h)}</h2>
        <p>{t.sheet.p}</p>
        <Spec rows={t.eras.map(([name], i) => [i === 0 ? '2022' : i === 4 ? t.ruler[4] : `${t.mo[i]} 202${[2, 5, 5, 6, 6][i]}`, name])} />
        <Acts>
          <ThreadLink href={`/${lang}/simple`}>{t.sheet.open}</ThreadLink>
          <ThreadLink data-go="replay" dir="replay">
            {t.sheet.again}
          </ThreadLink>
        </Acts>
      </>
    ),
    fc: (
      <>
        <h2>{rich(t.fc.h)}</h2>
        <p>{t.fc.p}</p>
        <Spec rows={t.fc.spec.map(([k, v]) => [k, v])} />
        <ol className="steps">
          {t.fc.steps.map(([b, s], i) => (
            <li key={i}>
              <i>{ROMAN[i]}.</i>
              <span>
                <b>{b}</b> {s}
              </span>
            </li>
          ))}
        </ol>
        <Acts>
          <ThreadLink href={fitcheck.site}>{t.fc.open}</ThreadLink>
          <ThreadLink href={fitcheck.appStore}>{t.fc.store}</ThreadLink>
        </Acts>
      </>
    ),
    work: (
      <>
        <h2>{rich(t.work.h)}</h2>
        <p>{t.work.p}</p>
        <ol className="pidx">
          {projects.map((p, i) => (
            <li key={p.slug}>
              {/* Plain <a> so Panel's onClick intercepts cleanly (flyTo + FLIP) while Cmd/middle-click still opens a new tab */}
              <a href={`/${lang}/work/${p.slug}`} data-go={`p${i}`}>
                <em>{ROMAN[i]}.</em>
                <b>{p.name}</b>
                <span className="y">{p.year}</span>
                <small>{t.short[i]}</small>
              </a>
            </li>
          ))}
        </ol>
      </>
    ),
    story: (
      <>
        <h2>{rich(t.story.h)}</h2>
        <LiveCommits label={t.story.live} lang={lang} />
        <ol className="tl">
          {t.timeline.map(([date, title, d], i) => (
            <li key={i}>
              <span className="dt">
                {date}
                <span className="br">{COMMITS[i]?.br}</span>
              </span>
              <div>
                <b>{title}</b>
                <p>{d}</p>
              </div>
            </li>
          ))}
        </ol>
      </>
    ),
    talk: (
      <>
        <h2>{rich(t.talk.h)}</h2>
        <p>{t.talk.p}</p>
        {t.qa.map(([q, a], i) => (
          <div key={i} className="qa">
            <p className="q">{q}</p>
            <blockquote>{rich(a)}</blockquote>
          </div>
        ))}
      </>
    ),
    skills: (
      <>
        <h2>{rich(t.skills.h)}</h2>
        <p>{t.skills.p}</p>
        <Spec
          sk
          rows={skills.map(s => [
            <>
              {s.name}
              {s.core && <i>{t.skills.core}</i>}
            </>,
            <Level key={s.name} n={s.level} of={`${s.level} / 5`} />,
          ])}
        />
      </>
    ),
    ask: (
      <>
        <h2>{rich(t.ask.h)}</h2>
        <p>{t.ask.p}</p>
        <AskForm
          lang={lang}
          labels={{ ...t.ask, wait: t.desk.askWait, fail: t.desk.askFail }}
        />
      </>
    ),
    cv: (
      <>
        <h2>{rich(t.cv.h)}</h2>
        <p>{t.cv.p}</p>
        <CvPanel
          lang={lang}
          baseDoc={cvDoc(t)}
          enDoc={lang === 'en' ? undefined : cvDoc(en)}
          spec={cvSpec}
          labels={{
            for: t.cv.for,
            anyone: t.cv.anyone,
            pdf: t.cv.pdf,
            pdfEn: t.cvdoc.ui.pdfEn,
            plain: t.cv.plain,
            write: t.cv.write,
            th: t.cv.th,
            tp: t.cv.tp,
            tl: t.cv.tl,
            tph: t.cv.tph,
            tb: t.cv.tb,
            wait: t.desk.askWait,
            fail: t.desk.askFail,
            pdfUi: t.cvdoc.ui,
          }}
        />
      </>
    ),
    contact: (
      <>
        <h2>{rich(t.contact.h)}</h2>
        <p>{t.contact.p}</p>
        <Spec
          rows={[
            ['Email', <a key="e" href={`mailto:${person.email}`}>{person.email}</a>],
            ['LinkedIn', <a key="l" href={person.links.linkedin} target="_blank" rel="noopener noreferrer">in/mykhailo-khimich</a>],
            ['GitHub', <a key="g" href={person.links.github} target="_blank" rel="noopener noreferrer">github.com/1curafu</a>],
            [t.contact.based, t.contact.basedV],
          ]}
        />
        <ContactLetter
          desk
          labels={{ ...t.mag.back, name: t.contact.name, mail: t.contact.mail, msg: t.contact.msg, send: t.contact.send }}
        />
      </>
    ),
  }
}

/** Plain panel titles for the clip, e.g. "No. 01 · Fitcheck · my startup". */
export const panelTitle = (t: Dict, key: PanelKey) => plain(t.pno[key])
