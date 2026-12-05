import Image from 'next/image'
import Link from 'next/link'
import FactsLine from '@/components/ui/FactsLine'
import Rich from '@/components/ui/Rich'
import ThreadLink from '@/components/ui/ThreadLink'
import { fitcheck, person, projects, skills } from '@/content/cv'
import type { Dict, Locale } from '@/i18n'
import ContactLetter from './ContactLetter'
import CopyEmail from './CopyEmail'
import { CHAPTERS, COMMITS, PAGES } from './chapters'
import { ART, GARMENTS, HANGER, SLOTS } from './drawings'
import portrait from './portrait.webp'

const ROMAN = ['i.', 'ii.', 'iii.']

/** A deterministic barcode: the same stripes on the server and in the browser. */
function Barcode() {
  let x = 0
  const bars: { x: number; w: number }[] = []
  for (let i = 0; i < 46; i++) {
    const w = [1, 1, 2, 3][(i * 7 + (i % 5)) % 4]
    if (i % 2 === 0) bars.push({ x, w })
    x += w + 0.6
  }
  return (
    <svg viewBox="0 0 120 46" aria-hidden="true">
      {bars.map((b, i) => (
        <rect key={i} x={b.x} y="0" width={b.w} height="46" fill="#EDE6D8" />
      ))}
    </svg>
  )
}

const Html = ({ html, className }: { html: string; className?: string }) => (
  <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
)

function Opener({ id, n, title, line }: { id: string; n: number; title: string; line: string }) {
  return (
    <section className="opener" id={id} data-opener>
      <div>
        <div className="num">{String(n).padStart(2, '0')}</div>
        <h2>
          <Rich text={title} />
        </h2>
        <p>{line}</p>
      </div>
    </section>
  )
}

/**
 * The simple version: a fashion magazine, Issue 01 (SPEC 8). Plain server-rendered HTML
 * that reads well without JavaScript; MagazineShell adds the motion on top.
 */
export default function Magazine({ lang, t }: { lang: Locale; t: Dict }) {
  const m = t.mag
  const talk = m.back.talk
  const accentFrom = talk.lastIndexOf(' ') + 1
  return (
    <>
      {/* COVER: turns like a page and shows the contents under it */}
      <section className="cover" id="cover">
        <div className="under">
          <div>
            <p className="k acc">{m.inside}</p>
            <h2>{m.contents}</h2>
          </div>
          <ol>
            {m.toc.map(([name, sub], i) => (
              <li key={i}>
                <a href={`#${CHAPTERS[i]}`}>
                  <span className="k">{String(i + 1).padStart(2, '0')}</span>
                  {sub ? `${name} — ${sub}` : name}
                  <span className="k">
                    {m.page} {PAGES[i]}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <div className="cover-page" id="coverPage">
          <Image src={portrait} alt={m.iv.photo} priority sizes="100vw" />
          <div className="shade" />
          <div className="issue k" style={{ color: 'rgba(237,230,216,.85)' }}>
            <span>{m.issueLine[0]}</span>
            <span className="hide-sm">{m.issueLine[1]}</span>
            <span className="hide-sm">{m.issueLine[2]}</span>
          </div>
          <div className="mast" id="mast" aria-label="Khimich">
            {'KHIMICH'.split('').map((c, i) => (
              <span key={i} aria-hidden="true">
                {c}
              </span>
            ))}
          </div>
          <div className="lines">
            <div className="cl" data-cl="l">
              <span className="wx">
                <i />
                {m.cover.kick}
              </span>
              <b>
                <Rich text={m.cover.l} />
              </b>
              <span>{m.cover.ls}</span>
            </div>
            <div className="cl mid" data-cl="b" style={{ textAlign: 'center', justifySelf: 'center' }}>
              <span className="name-line">{m.cover.mid}</span>
            </div>
            <div className="cl r" data-cl="r">
              <b>
                <Rich text={m.cover.r} />
              </b>
              <span>{m.cover.rs}</span>
              <div className="barcode" style={{ marginTop: 16 }}>
                <Barcode />
                <span className="k" style={{ color: 'rgba(237,230,216,.85)' }}>
                  {m.cover.bar[0]}
                  <br />
                  {m.cover.bar[1]}
                </span>
              </div>
            </div>
          </div>
          <div className="fold" id="fold" />
        </div>
      </section>

      <main>
        {/* 01 THE PRODUCT */}
        <Opener id="ch1" n={1} title={m.openers[0][0]} line={m.openers[0][1]} />
        <section className="page">
          <div className="wrap">
            <div className="spread" id="fc">
              <div>
                <p className="k acc" data-in>
                  {m.fcKicker}
                </p>
                <h3 data-split>
                  <Rich text={t.fc.h} />
                </h3>
                <p className="drop" data-in>
                  {t.fc.p}
                </p>
                <ol className="steps">
                  {t.fc.steps.map(([title, d], i) => (
                    <li key={i} data-in>
                      <span className="rn">{ROMAN[i]}</span>
                      <span>
                        <strong>{title}</strong>
                        <span className="d">{d}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <div data-in>
                  <FactsLine items={t.fc.spec.slice(1).map(([, v]) => v)} />
                </div>
                <div className="btns" data-in>
                  <ThreadLink feature href={fitcheck.site}>
                    {t.fc.open}
                  </ThreadLink>
                  <ThreadLink href={fitcheck.appStore}>{t.fc.store}</ThreadLink>
                </div>
              </div>
              <div className="stage" id="stage">
                <div className="stage-bg">
                  <div className="glow" />
                </div>
                <Phone t={t} />
                <div id="pieces">
                  {SLOTS.map(s => (
                    <Html key={s.k} className="piece" html={GARMENTS[s.k]} />
                  ))}
                </div>
                <div className="float f1">
                  <span className="k">{m.phone.today}</span>
                  <b>{m.phone.looks}</b>
                </div>
                <div className="float f2">
                  <span className="k">{m.phone.platforms}</span>
                  <b>{m.phone.plat}</b>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 02 THE COLLECTION */}
        <Opener id="ch2" n={2} title={m.openers[1][0]} line={m.openers[1][1]} />
        <section className="page" style={{ paddingBottom: 0 }}>
          <div className="rail-pin" id="railPin">
            <div className="wrap rail-head">
              <h3 data-split>
                <Rich text={m.rail.head} />
              </h3>
              <span className="k">{m.rail.count}</span>
            </div>
            <div className="rail" id="rail">
              <div className="hang info">
                <Html html={HANGER} className="contents" />
                <div className="tag">
                  <span className="k acc">{m.rail.infoK}</span>
                  <b>
                    <Rich text={m.rail.infoB} />
                  </b>
                  <span style={{ color: 'var(--ink2)', fontSize: 14 }}>{m.rail.infoP}</span>
                </div>
              </div>
              {projects.map((p, i) => (
                <Link key={p.slug} className="hang" href={`/${lang}/work/${p.slug}`} data-cur="open">
                  <Html html={HANGER} className="contents" />
                  <div className="tag">
                    <Html className="art" html={ART[p.slug]} />
                    <h4>{p.name}</h4>
                    <p>{t.short[i]}</p>
                    <div className="row">
                      <span className="k">
                        {p.year} · {p.stack.join(' · ')}
                      </span>
                      <span className="open">{m.rail.open} →</span>
                    </div>
                  </div>
                </Link>
              ))}
              <div className="hang info">
                <Html html={HANGER} className="contents" />
                <div className="tag">
                  <span className="k">{m.rail.moreK}</span>
                  <b>
                    <Rich text={m.rail.moreB} />
                  </b>
                  <ThreadLink href={person.links.github}>GitHub · 1curafu</ThreadLink>
                </div>
              </div>
            </div>
            <div className="wrap rail-hint k">{m.rail.hint}</div>
          </div>
        </section>

        {/* 03 THE INTERVIEW */}
        <Opener id="ch3" n={3} title={m.openers[2][0]} line={m.openers[2][1]} />
        <section className="page">
          <div className="wrap">
            <div className="iv">
              <div className="iv-left">
                <figure className="polaroid" id="polaroid" style={{ margin: 0 }}>
                  <Image src={portrait} alt={m.iv.photo} sizes="(max-width: 860px) 70vw, 340px" />
                  <figcaption>{m.iv.caption}</figcaption>
                </figure>
                <div className="sheet" id="sheet" aria-hidden="true">
                  {[0, 1, 2, 3].map(i => (
                    <Image key={i} src={portrait} alt="" sizes="160px" />
                  ))}
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path
                      id="grease"
                      d="M50 4 C 90 2, 98 30, 96 52 C 94 82, 70 98, 46 96 C 18 94, 4 74, 6 48 C 8 22, 26 6, 56 8"
                      fill="none"
                      stroke="#d0453a"
                      strokeWidth="3"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                </div>
                <div className="factfile" data-in>
                  <p className="k acc" style={{ margin: 0 }}>
                    {m.iv.fact}
                  </p>
                  <dl>
                    {m.iv.dl.map(([dt, dd]) => (
                      <div key={dt} className="contents">
                        <dt>{dt}</dt>
                        <dd>{dd}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
              <div>
                {t.qa.map(([q, a]) => (
                  <div key={q} className="qa">
                    <p className="q" data-in>
                      {q}
                    </p>
                    <blockquote data-words>
                      <Rich text={a} />
                    </blockquote>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 04 THE ARCHIVE */}
        <Opener id="ch4" n={4} title={m.openers[3][0]} line={m.openers[3][1]} />
        <section className="page">
          <div className="wrap">
            <div className="git" id="git">
              <svg className="graph" id="graph" aria-hidden="true" />
              <ol className="commits" id="commits">
                {t.timeline.map(([date, title, d], i) => (
                  <li key={i} className="commit" data-lane={COMMITS[i].lane}>
                    <span />
                    <div className="meta lbl">
                      <span style={{ color: 'var(--ink)' }}>{date}</span>
                      <span>{COMMITS[i].hash}</span>
                    </div>
                    <div className="body">
                      <span className="cmd" data-cmd={`$ git commit -m "${title}"`} />
                      <span className="br">{COMMITS[i].br}</span>
                      <h3>{title}</h3>
                      <p>{d}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="legend">
              <span>— main</span>
              <span>— school/ims</span>
              <span>— internship/collana</span>
              <span style={{ color: 'var(--acc)' }}>— feature/fitcheck</span>
            </div>
          </div>
        </section>

        {/* 05 THE TOOLKIT */}
        <Opener id="ch5" n={5} title={m.openers[4][0]} line={m.openers[4][1]} />
        <section className="page" style={{ paddingBottom: 'clamp(110px,12vw,170px)' }}>
          <div className="wrap">
            <div className="pile" id="pile" data-cur="drag">
              {skills.map(s => (
                <div key={s.name} className={s.core ? 'tg hot' : 'tg'}>
                  {s.name}
                  <small aria-label={`${s.level} / 5`}>
                    {'●'.repeat(s.level)}
                    {'○'.repeat(5 - s.level)}
                  </small>
                </div>
              ))}
            </div>
            <div className="tk-legend">
              <span>
                <b style={{ color: 'var(--acc)' }}>■</b> {m.tk.core}
              </span>
              <span>●●●●● {m.tk.level}</span>
              <span>{m.tk.drag}</span>
            </div>
          </div>
        </section>

        {/* BACK COVER */}
        <section className="backcover" id="back">
          <div className="wrap">
            <p className="k" style={{ color: '#0E0E10' }}>
              {m.back.kicker}
            </p>
            <h2 className="talk" id="talk" aria-label={talk} data-cur="drag" data-long={talk.length > 12 || undefined}>
              {talk.split('').map((c, i) =>
                c === ' ' ? (
                  <span key={i} className="sp" />
                ) : (
                  <span key={i} aria-hidden="true" className={i >= accentFrom ? 'l a' : 'l'}>
                    {c}
                  </span>
                ),
              )}
            </h2>
            <div className="bc-grid">
              <div>
                <p className="lead">{t.contact.p}</p>
                <div className="links">
                  <CopyEmail email={person.email} copy={m.back.copy} copied={m.back.copied} />
                  <a href={person.links.linkedin} target="_blank" rel="noopener noreferrer">
                    <span>LinkedIn</span>
                    <span>↗</span>
                  </a>
                  <a href={person.links.github} target="_blank" rel="noopener noreferrer">
                    <span>GitHub</span>
                    <span>↗</span>
                  </a>
                  <a href={fitcheck.site} target="_blank" rel="noopener noreferrer">
                    <span>Fitcheck</span>
                    <span>↗</span>
                  </a>
                </div>
              </div>
              <ContactLetter
                labels={{
                  dear: m.back.dear,
                  name: t.contact.name,
                  mail: t.contact.mail,
                  msg: t.contact.msg,
                  send: t.contact.send,
                  subject: m.back.subject,
                  sending: m.back.sending,
                  sent: m.back.sent,
                  error: m.back.error,
                }}
              />
            </div>
            <div className="colophon">
              <span>{m.back.colophon[0]}</span>
              <span>{m.back.colophon[1]}</span>
              <a href="#cover">{m.back.colophon[2]} ↑</a>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}

/** The Fitcheck phone: back first, it turns round and the garments fly onto its board. */
function Phone({ t }: { t: Dict }) {
  return (
    <div className="phone" id="phone">
      <div className="ph3d" id="ph3d">
        <div className="face front">
          <span className="btnside l b-act" />
          <span className="btnside l b-vu" />
          <span className="btnside l b-vd" />
          <span className="btnside r b-pw" />
          <span className="btnside r b-cam" />
          <span className="antenna a1" />
          <span className="antenna a2" />
          <span className="antenna a3" />
          <span className="antenna a4" />
          <div className="bezel">
            <div className="screen">
              <div className="island" />
              <div className="sbar">
                <span>9:41</span>
                <span className="ic">
                  <svg viewBox="0 0 18 12" aria-hidden="true">
                    <rect x="0" y="8" width="3" height="4" rx=".8" fill="currentColor" />
                    <rect x="5" y="5.5" width="3" height="6.5" rx=".8" fill="currentColor" />
                    <rect x="10" y="3" width="3" height="9" rx=".8" fill="currentColor" />
                    <rect x="15" y="0" width="3" height="12" rx=".8" fill="currentColor" />
                  </svg>
                  <svg viewBox="0 0 16 12" aria-hidden="true">
                    <path
                      d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0zM3.4 6.8a6.5 6.5 0 0 1 9.2 0l-1.5 1.5a4.4 4.4 0 0 0-6.2 0zM1.1 4.5a9.7 9.7 0 0 1 13.8 0l-1.5 1.5a7.6 7.6 0 0 0-10.8 0z"
                      fill="currentColor"
                    />
                  </svg>
                  <svg viewBox="0 0 27 12" aria-hidden="true">
                    <rect x=".5" y=".5" width="23" height="11" rx="3.2" fill="none" stroke="currentColor" opacity=".45" />
                    <rect x="2.2" y="2.2" width="17" height="7.6" rx="1.8" fill="currentColor" />
                    <path d="M25 4v4a2 2 0 0 0 0-4z" fill="currentColor" opacity=".45" />
                  </svg>
                </span>
              </div>
              <div className="scr-top">
                fitcheck<b>.</b>
                <span className="scr-wx">{t.mag.phone.wx}</span>
              </div>
              <div className="board" id="board" />
              <div className="cap" id="cap">
                <b>{t.mag.phone.cap}</b>
                {t.mag.phone.capP}
              </div>
              <div className="homebar" />
              <div className="glare" />
            </div>
          </div>
        </div>
        <div className="face back" aria-hidden="true">
          <div className="plateau">
            <span className="lens lz1" />
            <span className="lens lz2" />
            <span className="lens lz3" />
            <span className="flash" />
            <span className="lidar" />
          </div>
        </div>
      </div>
    </div>
  )
}
