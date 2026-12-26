import type { CvDoc } from '@/content/cvDoc'

/** The plain CV as a sheet of paper: a margin column of labels, facts on the right. */
export default function CvDocument({ doc }: { doc: CvDoc }) {
  return (
    <article className="pl-doc" id="cv-doc">
      <header className="pl-h">
        <p className="mk">
          {doc.mark[0]}
          <br />
          {doc.mark[1]}
        </p>
        <h1>{doc.name}</h1>
        <p className="role">{doc.role}</p>
        <p className="ct">
          {doc.contact.map(c =>
            c.href ? (
              <a key={c.text} href={c.href} {...(c.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                {c.text}
              </a>
            ) : (
              <span key={c.text}>{c.text}</span>
            ),
          )}
        </p>
      </header>
      {doc.sections.map(s => (
        <section key={s.label} className={s.tailored ? 'pl-s for' : 'pl-s'}>
          <h2>{s.label}</h2>
          {s.items.map((e, i) => (
            <div key={i} className={e.row ? 'pl-e row' : 'pl-e'}>
              {e.title && <b>{e.title}</b>}
              {e.date && <span className="dt">{e.date}</span>}
              {e.sub && <span className="sub">{e.sub}</span>}
              {e.text && <p>{e.text}</p>}
              {e.list && (
                <ul>
                  {e.list.map(l => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </section>
      ))}
      <footer className="pl-foot">
        <span>{doc.name}</span>
        <span>{doc.foot}</span>
      </footer>
    </article>
  )
}
