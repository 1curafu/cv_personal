import type { CSSProperties, ReactNode } from 'react'
import { rich } from '@/components/ui/Rich'
import Phone from '@/components/shared/Phone'
import { ART, GARMENTS, SLOTS } from '@/components/simple/drawings'
import { COMMITS } from '@/components/simple/chapters'
import { person, projects, skills } from '@/content/cv'
import type { Dict } from '@/i18n'
import portrait from '@/components/simple/portrait.webp'
import { SCISSORS, SKETCH, SPOOL, STAMP } from './art'
import { ITEMS, STICKY, type Item } from './layout'

const svg = (html: string) => ({ dangerouslySetInnerHTML: { __html: html } })

/** What the needle's tag says over each thing on the desk. */
function curName(t: Dict, it: Item): string {
  if (it.open === 'fc') return 'Fitcheck'
  if (it.open === 'p0' || it.open === 'p1' || it.open === 'p2') return projects[+it.open[1]].name
  const by: Record<string, string> = {
    story: t.cur.story,
    talk: t.cur.talk,
    skills: it.id === 'cloth' ? t.cur.touch : t.cur.skills,
    ask: t.cur.ask,
    cv: t.cur.printer,
    contact: it.id === 'env' ? t.cur.env : t.cur.card,
    scissors: t.cur.scissors,
    oldcv: t.cur.oldcv,
  }
  return (it.open && by[it.open]) || t.cur.open
}

/** The git history drawn as a sewing pattern: lanes, forks and the dashed line to today. */
function Pattern({ t }: { t: Dict }) {
  const rowH = 92
  const lx = (l: number) => 18 + l * 26
  const ys = COMMITS.map((_, i) => 18 + i * rowH)
  const yl = 18 + COMMITS.length * rowH
  const end = yl + 30
  const col = ['#0E0E10', '#6f6a5f', '#a98463', '#B86A47']
  const paths = [`M${lx(0)} 0 V ${end}`]
  const strokes = [col[0]]
  COMMITS.forEach((c, i) => {
    if (!('fork' in c) || !c.fork) return
    const y0 = ys[i] - 60
    const x0 = lx(0)
    const x1 = lx(c.lane)
    let p = `M${x0} ${y0} C ${x0} ${y0 + 34}, ${x1} ${y0 + 26}, ${x1} ${ys[i]}`
    p += 'merge' in c && c.merge ? ` C ${x1} ${ys[i] + 40}, ${x0} ${ys[i] + 30}, ${x0} ${ys[i] + 74}` : ` V ${end}`
    paths.push(p)
    strokes.push(col[c.lane])
  })
  return (
    <div className="trace">
      <span className="tape" style={{ left: '18%' }} />
      <span className="tape" style={{ left: '82%', rotate: '5deg' }} />
      <div className="h">
        <span className="k">{t.pno.story}</span>
        <b>{t.story.h.replace(/<\/?em>/g, '')}</b>
      </div>
      <div className="tg">
        <svg viewBox={`0 0 110 ${end}`} style={{ height: end }} aria-hidden="true">
          <g fill="none" strokeWidth="2.4" strokeDasharray="7 5" strokeLinecap="round">
            {paths.map((d, i) => (
              <path key={i} d={d} stroke={strokes[i]} />
            ))}
          </g>
          {COMMITS.map((c, i) => {
            const head = 'head' in c && c.head
            return (
              <circle
                key={c.hash}
                cx={lx(c.lane)}
                cy={ys[i]}
                r={head ? 8 : 6}
                fill={head ? '#f4efe5' : col[c.lane]}
                stroke={col[c.lane]}
                strokeWidth={head ? 3 : 0}
              />
            )
          })}
          <path d={`M${lx(3)} ${ys[ys.length - 1]} V ${yl}`} stroke="#B86A47" strokeWidth="2.4" strokeDasharray="7 5" fill="none" />
          <circle cx={lx(3)} cy={yl} r="6" fill="#B86A47" />
          <circle cx={lx(3)} cy={yl} r="6" fill="none" stroke="#B86A47" strokeWidth="2">
            <animate attributeName="r" values="6;18" dur="1.6s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;0" dur="1.6s" repeatCount="indefinite" />
          </circle>
        </svg>
        <ol>
          {t.timeline.map(([date, title], i) => (
            <li key={i}>
              <span>
                {date} · <i>{COMMITS[i]?.br}</i>
              </span>
              <b>{title}</b>
            </li>
          ))}
          <li className="latest">
            <span>
              {t.story.latest} · <span id="lcm-meta">…</span>
            </span>
            <b id="lcm">&nbsp;</b>
          </li>
        </ol>
      </div>
      <span className="cut">{t.desk.cut}</span>
    </div>
  )
}

/** Fabric swatches for the skills. Phase 6 replaces them with the Three.js cloth. */
function Swatches({ touchLabel }: { touchLabel: string }) {
  return (
    <div className="cloth dom nopan" data-cur-label={touchLabel}>
      {skills.slice(0, 15).map(s => (
        <div key={s.name} className="sw" style={{ background: s.core ? '#B86A47' : '#34333a' }}>
          <span>{s.name}</span>
        </div>
      ))}
    </div>
  )
}

function inner(t: Dict, it: Item): ReactNode {
  switch (it.id) {
    case 'tape':
      return (
        <div className="tape-m">
          {Array.from({ length: 18 }, (_, i) => (
            <span key={i} style={{ left: i * 100 + 6 }}>
              {i}
            </span>
          ))}
        </div>
      )
    case 'ring':
      return <div className="ring" />
    case 'spool':
      return <div style={{ height: '100%' }} {...svg(SPOOL)} />
    case 'scissors':
      return <div style={{ height: '100%' }} {...svg(SCISSORS)} />
    case 'stamp':
      return <div style={{ position: 'relative', width: '100%', height: '100%' }} {...svg(STAMP)} />
    case 'fc':
      return (
        <Phone
          t={t}
          capClass="cap2"
          board={SLOTS.map(sl => (
            <div
              key={sl.k}
              className="gp"
              style={{ left: `${sl.x * 100}%`, top: `${sl.y * 100}%`, width: `${sl.w * 100}%`, height: `${sl.h * 100}%` }}
              {...svg(GARMENTS[sl.k])}
            />
          ))}
        />
      )
    case 'jacket':
    case 'shoes':
      return <div className="garment" style={{ height: '100%' }} {...svg(GARMENTS[it.id])} />
    case 'fctag':
      return (
        <div className="paper tagp">
          <span className="k">{t.fc.tag[0]}</span>
          <b>{rich(t.fc.tag[1])}</b>
          <span>{t.fc.tag[2]}</span>
        </div>
      )
    case 'vela':
    case 'trails':
    case 'sky': {
      const p = projects.find(q => q.slug === it.id)!
      return (
        <div className="paper polaroid">
          <span className="tape" />
          <div className="ph">
            <div className="fin" {...svg(ART[it.id])} />
            <div className="sk" {...svg(SKETCH[it.id])} />
          </div>
          <div className="cap">
            <b>{p.name}</b>
            <span>{p.year}</span>
          </div>
        </div>
      )
    }
    case 'story':
      return <Pattern t={t} />
    case 'n1':
    case 'n2':
    case 'n3':
    case 'n4': {
      const i = +it.id[1] - 1
      return (
        <div className="sticky" style={{ background: STICKY[i] }}>
          <p>Q. {t.qa[i][0]}</p>
          <blockquote>{rich(t.qa[i][1])}</blockquote>
        </div>
      )
    }
    case 'me':
      return (
        <figure className="paper mini-pol" style={{ margin: 0, position: 'relative' }}>
          <span className="tape" style={{ width: 80, marginLeft: -40 }} />
          {/* eslint-disable-next-line @next/next/no-img-element -- inside a scaled 3600 px world; next/image sizes would be wrong */}
          <img src={portrait.src} alt="" width={190} height={237} loading="lazy" draggable={false} />
          <figcaption>{t.desk.me}</figcaption>
        </figure>
      )
    case 'cloth':
      return <Swatches touchLabel={t.cur.touch} />
    case 'sklabel':
      return (
        <div className="paper tagp" style={{ padding: '16px 18px' }}>
          <span className="k">{t.skills.label[0]}</span>
          <b style={{ fontSize: 24 }}>{rich(t.skills.label[1])}</b>
          <span>{t.skills.label[2]}</span>
        </div>
      )
    case 'oldcv':
      return (
        <div className="oldcv" style={{ position: 'relative' }}>
          <h4>{t.desk.oldcv[0]}</h4>
          <p style={{ textAlign: 'center' }}>{t.desk.oldcv[1]}</p>
          {t.desk.oldcv.slice(2, 6).map(l => {
            const [, label, rest] = l.split(/<\/?b>/)
            return (
              <p key={label}>
                <b>{label}</b>
                {rest}
              </p>
            )
          })}
          <span className="stmp">{t.desk.oldcv[6]}</span>
        </div>
      )
    case 'ask':
      return (
        <div className="asknote">
          <span className="t">{t.ask.note[0]}</span>
          <span className="q">{t.ask.note[1]}</span>
          <span className="a">{t.ask.note[2]}</span>
        </div>
      )
    case 'printer':
      return (
        <div className="printer">
          <div className="pb" />
          <span className="pl">{t.desk.printer}</span>
          <span className="led" />
          <span className="slot" />
          <div className="out">
            <div className="cvp">
              <b>{person.name}</b>
              <small>{t.cvdoc.role}</small>
              <small className="for" />
              <i style={{ width: '90%' }} />
              <i style={{ width: '70%' }} />
              <i style={{ width: '82%' }} />
              <i style={{ width: '55%' }} />
              <i style={{ width: '88%' }} />
              <i style={{ width: '64%' }} />
              <i style={{ width: '76%' }} />
            </div>
          </div>
        </div>
      )
    case 'env':
      return (
        <div className="envelope">
          <span className="seal">MK</span>
          <span className="to">{t.contact.env}</span>
        </div>
      )
    case 'card':
      return (
        <div className="paper bcard">
          <div>
            <b>{person.name}</b>
            <span style={{ marginTop: 4 }}>{t.cvdoc.role}</span>
          </div>
          <div>
            <span>{person.email}</span>
            <span>linkedin.com/in/mykhailo-khimich</span>
            <span>github.com/1curafu</span>
          </div>
        </div>
      )
  }
  return null
}

/** Everything lying on the desk, rendered on the server; the desk client adds the camera. */
export default function DeskItems({ t }: { t: Dict }) {
  return (
    <>
      {ITEMS.map(it => {
        const style = { left: it.x, top: it.y, width: it.w, height: it.h, '--r': `${it.r}deg` } as CSSProperties
        const cls = ['item', it.decor && 'decor', it.cls].filter(Boolean).join(' ')
        if (!it.open)
          return (
            <div key={it.id} id={`it-${it.id}`} className={cls} style={style} aria-hidden="true">
              <div className="in">{inner(t, it)}</div>
            </div>
          )
        const name = curName(t, it)
        return (
          <div
            key={it.id}
            id={`it-${it.id}`}
            className={cls}
            style={style}
            data-open={it.open}
            data-cur-label={name}
            role="button"
            tabIndex={0}
            aria-label={`${t.desk.openX}: ${name}`}
          >
            <div className="in" aria-hidden="true">
              {inner(t, it)}
            </div>
          </div>
        )
      })}
    </>
  )
}
