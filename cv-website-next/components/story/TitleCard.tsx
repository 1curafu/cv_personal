import type { Dict } from '@/i18n'

/**
 * The first screen: "Every site starts ugly." It sits over the desk stage; the story
 * reveals it line by line on load and scrubs it away as you scroll (SPEC 1).
 */
export default function TitleCard({ t }: { t: Dict }) {
  return (
    <div className="ttl">
      <p className="k">{t.ttl.k}</p>
      <h1 className="big">
        <span className="ln">
          <span>{t.ttl.l1}</span>
        </span>
        <span className="ln">
          <span>
            {t.ttl.l2}
            <span className="ugly">{t.ttl.ugly}</span>.
          </span>
        </span>
      </h1>
      <p className="sub">{t.ttl.sub}</p>
      <i className="cue" aria-hidden="true" />
    </div>
  )
}
