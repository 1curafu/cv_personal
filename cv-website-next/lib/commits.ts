import { person, projects } from '@/content/cv'

const path = (url: string) => url.toLowerCase().replace('https://github.com/', '').replace(/\/+$/, '')
const OWNER = path(person.links.github)
/** Project repositories that live under another account, such as the school's. */
export const ELSEWHERE = projects.flatMap(p => p.code ? [path(p.code)] : []).filter(r => !r.startsWith(`${OWNER}/`))

/**
 * Anyone can write his name and email into a commit of their own, and GitHub's search then lists it
 * as his. So only repositories he controls count, whatever the author field says.
 */
const isOwnRepo = (url: string) => {
  if (!url.startsWith('https://github.com/')) return false
  const p = path(url)
  return p.startsWith(`${OWNER}/`) || ELSEWHERE.some(r => p.startsWith(`${r}/`))
}

export type Commit = { hash: string; msg: string; url: string; repo?: string; date?: string }

type GitHubCommit = {
  sha?: string
  html_url?: string
  parents?: unknown[]
  commit?: { message?: string; author?: { date?: string } }
  repository?: { name?: string; private?: boolean }
}

/** Turns GitHub's answer into rows. Private repositories, merges and other people's repositories never get through. */
export function toCommits(list: GitHubCommit[], fromSearch: boolean): Commit[] {
  const out: Commit[] = []
  for (const c of list) {
    // a token may see private work: only what GitHub itself calls public is shown
    if ((fromSearch || c.repository) && c.repository?.private !== false) continue
    const msg = c.commit?.message?.split('\n')[0].trim().slice(0, 96)
    if (!c.sha || !msg || (c.parents?.length ?? 1) > 1 || /^(merge\b|initial commit$)/i.test(msg)) continue
    if (!c.html_url || !isOwnRepo(c.html_url)) continue
    out.push({ hash: c.sha.slice(0, 7), msg, url: c.html_url, repo: c.repository?.name, date: c.commit?.author?.date })
  }
  return out
}

/** The newest first, but no more than `per` from one repository, so one busy evening does not fill the list. */
export function spread(list: Commit[], per: number, total: number): Commit[] {
  const seen = new Map<string, number>()
  return list
    .filter(c => {
      const n = (seen.get(c.repo ?? '') ?? 0) + 1
      seen.set(c.repo ?? '', n)
      return n <= per
    })
    .slice(0, total)
}

/** "3 hours ago" in the visitor's language. */
export function ago(date: string | undefined, lang: string, now = Date.now()): string {
  const t = date ? Date.parse(date) : NaN
  if (Number.isNaN(t)) return ''
  const s = Math.min(0, (t - now) / 1000)
  const f = new Intl.RelativeTimeFormat(lang === 'ua' ? 'uk' : lang, { numeric: 'auto' })
  for (const [unit, len] of [['year', 31_536_000], ['month', 2_592_000], ['week', 604_800], ['day', 86_400], ['hour', 3600], ['minute', 60]] as const)
    if (-s >= len) return f.format(Math.round(s / len), unit)
  return f.format(0, 'minute')
}
