import type { Dict } from '@/i18n'
import { person, projects } from './cv'

export type CvEntry = {
  title?: string
  date?: string
  sub?: string
  text?: string
  list?: string[]
  /** `row`: a short label and a value on one line (skills, languages). */
  row?: boolean
}
export type CvSection = { label: string; items: CvEntry[]; tailored?: boolean }
export type CvDoc = {
  mark: string[]
  name: string
  role: string
  contact: { text: string; href?: string }[]
  sections: CvSection[]
  foot: string
}

/** A CV rewritten for one company by the AI (phase 7). */
export type Tailored = { who: string; summary: string; highlights: string[]; order?: string[] }

const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')

/**
 * One source for the plain CV page and the PDF, in the visitor's language.
 * Only public facts: never an address, phone, birth date, nationality or references' contacts.
 */
export function cvDoc(t: Dict, tailored?: Tailored): CvDoc {
  const c = t.cvdoc
  const order = tailored?.order ?? projects.map(p => p.slug)
  const projs = order
    .map(slug => projects.findIndex(p => p.slug === slug))
    .filter(i => i >= 0)
    .map(i => projects[i] && { p: projects[i], i })
  return {
    mark: c.mk,
    name: person.name,
    role: c.role,
    contact: [
      { text: c.place },
      { text: person.email, href: `mailto:${person.email}` },
      { text: host(person.links.linkedin), href: person.links.linkedin },
      { text: host(person.links.github), href: person.links.github },
    ],
    sections: [
      { label: c.labels.profile, items: [{ text: c.summary }] },
      ...(tailored ? [{ label: tailored.who, tailored: true, items: [{ text: tailored.summary, list: tailored.highlights }] }] : []),
      { label: c.labels.now, items: [{ ...c.now, sub: 'fitcheck.space · App Store' }] },
      { label: c.labels.experience, items: [c.exp] },
      {
        label: c.labels.projects,
        items: projs.map(({ p, i }) => ({
          title: p.name,
          date: String(p.year),
          sub: `${p.stack.join(' · ')} · ${host(p.live)}`,
          text: t.projectsLong[i],
        })),
      },
      {
        label: c.labels.education,
        items: c.edu.map(([title, date, text]) => ({ title, date, ...(text ? { text } : {}) })),
      },
      { label: c.labels.skills, items: c.skills.map(([title, text]) => ({ title, text, row: true })) },
      { label: c.labels.languages, items: c.langs.map(([title, text]) => ({ title, text, row: true })) },
      { label: c.labels.references, items: [{ text: c.refs }] },
    ],
    foot: tailored ? `${c.mk[0]} · ${tailored.who}` : `${c.place} · ${c.mk[1]}`,
  }
}
