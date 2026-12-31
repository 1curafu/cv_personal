import { rich } from '@/components/ui/Rich'
import type { Dict } from '@/i18n'
import cover from '@/components/simple/photos/cover.webp'
import coverFg from '@/components/simple/photos/cover-fg.webp'

/** Address in the browser bar: the real one until a domain is bought (no invented domain). */
const ADDR = 'cv-personal-hazel.vercel.app'

/**
 * The grown page in the middle of the desk: the 2026 cover of the simple version, in a
 * browser window (SPEC 1.3). Drawn at viewport size and scaled down by the desk.
 * Phase 5 grows it from the 2022 page with the story.
 */
export default function SheetCover({ t }: { t: Dict }) {
  const c = t.mag.cover
  return (
    <div className="site e4" aria-hidden="true">
      <div className="chrome">
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
        <span className="addr">
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <rect x="2" y="5.5" width="8" height="6" rx="1.5" fill="currentColor" />
            <path d="M4 5.5V4a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          </svg>
          <span>{ADDR}</span>
        </span>
      </div>
      <div className="pg cov">
        <div className="c-iss">
          <span>{t.mag.issueLine[0]}</span>
          <span className="hs">{t.mag.issueLine[1]}</span>
          <span className="hs">{t.mag.issueLine[2]}</span>
        </div>
        <div className="c-mast">KHIMICH</div>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn inside a scaled sheet */}
        <img className="c-ph" src={cover.src} alt="" draggable={false} />
        {/* eslint-disable-next-line @next/next/no-img-element -- foreground subject over masthead */}
        <img className="c-ph c-ph-fg" src={coverFg.src} alt="" aria-hidden="true" draggable={false} />
        <div className="c-l">
          <span className="c-wx" data-wx-cover="">
            {c.kick}
          </span>
          <b>{rich(c.l)}</b>
          <span>{c.ls}</span>
        </div>
        <div className="c-m">{c.mid}</div>
        <div className="c-r">
          <b>{rich(c.r)}</b>
          <span>{c.rs}</span>
          <span className="c-bc">
            <svg viewBox="0 0 120 46" aria-hidden="true">
              {Array.from({ length: 34 }, (_, k) => (
                <rect key={k} x={k * 3.5} y="0" width={[1, 2, 1, 1.5, 2.5][k % 5]} height={k % 7 === 0 ? 46 : 40} fill="currentColor" />
              ))}
            </svg>
            <span>
              {c.bar[0]}
              <br />
              {c.bar[1]}
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}
