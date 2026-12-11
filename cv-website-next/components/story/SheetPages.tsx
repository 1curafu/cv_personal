import type { ReactNode } from 'react'
import SheetCover from '@/components/desk/SheetCover'
import type { Dict } from '@/i18n'

/** Browser bar addresses of each era, as they really were (the last one is the live site). */
const ADDR = [
  'file:///Users/mykhailo/Desktop/index.html',
  'file:///Users/mykhailo/my-cv-website/index.html',
  '127.0.0.1:5500/my-cv-website/',
  'cv-personal-hazel.vercel.app',
]

/** Real component seams of the June 2026 Next.js site, in CSS px of a 1440 / 390 wide page. */
const SL = {
  d: [['<Nav />', 0, 76], ['<Hero />', 76, 792], ['<Marquee />', 868, 95], ['<About />', 963, 791], ['<Work />', 1754, 989]],
  m: [['<Nav />', 0, 76], ['<Hero />', 76, 807], ['<Marquee />', 883, 71], ['<About />', 954, 771], ['<Work />', 1725, 1117]],
} as const

const Lock = () => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <rect x="2" y="5.5" width="8" height="6" rx="1.5" fill="currentColor" />
    <path d="M4 5.5V4a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
  </svg>
)

function Site({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className={`site e${n}${n === 0 ? ' vis' : ''}`} aria-hidden="true">
      <div className="chrome">
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
        <span className="addr">
          {n >= 3 && <Lock />}
          <span>{ADDR[n]}</span>
        </span>
      </div>
      {children}
    </div>
  )
}

/** A real screenshot of an old CV site from git history; phones get the phone layout. */
const Shot = ({ v }: { v: string }) => (
  <div className="pg shot">
    <picture>
      <source media="(max-width: 860px)" srcSet={`/eras/${v}-m.webp`} />
      <img className="sc" src={`/eras/${v}-d.webp`} alt="" width={1440} height={900} loading="lazy" draggable={false} decoding="async" />
    </picture>
  </div>
)

/**
 * The page that grows up (SPEC 1): a 2022 joke page, three real CV sites from git, then the
 * 2026 cover. One finished copy per era; the story wipes from one to the next.
 */
export default function SheetPages({ t }: { t: Dict }) {
  const y = t.y2k
  return (
    <>
      <i className="wedge" />
      <div className="crt" />
      <Site n={0}>
        <div className="pg">
          <div className="uc">
            <b>{y.uc}</b>
          </div>
          <div className="mq">
            <span>{y.mq}</span>
          </div>
          <table className="lay">
            <tbody>
              <tr>
                <td className="side">
                  <b>{y.menu}</b>
                  {y.links.map(l => (
                    <a key={l} tabIndex={-1}>
                      {l}
                    </a>
                  ))}
                  <span className="alt">
                    <i />
                    {y.alt}
                  </span>
                  <small>{y.made}</small>
                </td>
                <td className="main">
                  <h1>
                    Mykhailo <i>Khimich</i>
                  </h1>
                  <p>{y.hello}</p>
                  <p>
                    {y.place} · <a tabIndex={-1}>{y.mail}</a>
                  </p>
                  <hr />
                  <h2>{y.proj}</h2>
                  <p>
                    {y.soon} <b className="new">{y.neu}</b>
                  </p>
                  <h2>{y.sk}</h2>
                  <ul>
                    {y.skl.map(s => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  <h2>{y.gb}</h2>
                  <p>
                    {y.name} <span className="gb" /> <span className="btn">{y.submit}</span>
                  </p>
                  <p>
                    <i>{y.last}</i>
                  </p>
                </td>
              </tr>
            </tbody>
          </table>
          <p className="ft">
            {y.visitor} <b className="ctr">000417</b> · {y.best}
          </p>
        </div>
      </Site>
      <Site n={1}>
        <Shot v="v1" />
      </Site>
      <Site n={2}>
        <Shot v="v2" />
      </Site>
      <Site n={3}>
        <div className="pg slices">
          {(['d', 'm'] as const).map(k => (
            <div key={k} className={`stk stk-${k}`}>
              {SL[k].map(([name, y0, h]) => (
                <div key={name} className="sl" data-c={name} style={{ '--y0': y0, '--h': h } as React.CSSProperties} />
              ))}
            </div>
          ))}
        </div>
      </Site>
      <SheetCover t={t} />
    </>
  )
}
