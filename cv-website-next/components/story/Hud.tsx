import type { Dict } from '@/i18n'

/**
 * The making-of HUD on the left (SPEC 3): the year with its last digit rolling, the month
 * beside it (two eras share 2025 and two share 2026), the era's name and a ruler.
 * The story switches eras by moving the columns; see `setEra` in story.ts.
 */
export default function Hud({ t }: { t: Dict }) {
  return (
    <>
      <div className="hud" aria-live="polite">
        <p className="k acc" style={{ margin: 0 }}>
          {t.ttl.hud}
        </p>
        <div className="yr" aria-hidden="true">
          202
          <span className="roll">
            <span className="col ycol">
              {[2, 5, 5, 6, 6].map((d, i) => (
                <i key={i}>{d}</i>
              ))}
            </span>
          </span>
          <span className="mo">
            <span className="col mcol">
              {t.mo.map((m, i) => (
                <i key={i}>{m || ' '}</i>
              ))}
            </span>
          </span>
        </div>
        <h2 className="eraT">{t.eras[0][0]}</h2>
        <p className="d eraD">{t.eras[0][1]}</p>
        <ol className="ruler" aria-hidden="true">
          <i className="rf" />
          {t.ruler.map(r => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      </div>
      <div className="scrollhint">{t.ttl.hint}</div>
    </>
  )
}
