import { NextResponse } from 'next/server'
import { ELSEWHERE, spread, toCommits, type Commit } from '@/lib/commits'

const USER = '1curafu'
const REPO = `${USER}/cv_personal`

const answer = (list: Commit[]) =>
  NextResponse.json({ ...list[0], list }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } })

async function github(path: string): Promise<unknown> {
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'atelier-khimich' }
  // Only search results carry an explicit repository visibility flag.
  if (path.startsWith('/search/') && process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const res = await fetch(`https://api.github.com${path}`, { headers, next: { revalidate: 300 }, signal: AbortSignal.timeout(5000) })
  if (!res.ok) throw new Error(String(res.status))
  return res.json()
}

/** The latest commits across the public repositories on GitHub, cached five minutes. */
export async function GET() {
  try {
    const where = [`user:${USER}`, ...ELSEWHERE.map(r => `repo:${r}`)].join('+')
    const found = (await github(`/search/commits?q=author:${USER}+${where}+is:public&sort=author-date&order=desc&per_page=50`)) as { items?: [] }
    const list = spread(toCommits(found.items ?? [], true), 2, 6)
    if (list.length) return answer(list)
  } catch {}
  try {
    const list = toCommits((await github(`/repos/${REPO}/commits?per_page=15`)) as [], false).slice(0, 6)
    if (list.length) return answer(list.map(c => ({ ...c, repo: 'cv_personal' })))
  } catch {}
  // A deployment can originate from a private branch or repository.
  return NextResponse.json({ msg: null, list: [] })
}
