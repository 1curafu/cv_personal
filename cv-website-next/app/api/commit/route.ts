import { NextResponse } from 'next/server'
import { ELSEWHERE, spread, toCommits, type Commit } from '@/lib/commits'

const USER = '1curafu'
const REPO = `${USER}/cv_personal`

const answer = (list: Commit[]) =>
  NextResponse.json({ ...list[0], list }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } })

/**
 * Without GitHub: the commit this deployment was built from, which Vercel tells us. Never a
 * made-up one: with no `msg` the desk and the magazine leave the rows out.
 */
function deployed() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA
  const msg = process.env.VERCEL_GIT_COMMIT_MESSAGE?.split('\n')[0].slice(0, 96)
  if (!sha || !msg || /^merge\b/i.test(msg)) return NextResponse.json({ msg: null, list: [] })
  const one: Commit = { hash: sha.slice(0, 7), msg, url: `https://github.com/${REPO}/commit/${sha}`, repo: 'cv_personal' }
  return NextResponse.json({ ...one, list: [one] })
}

async function github(path: string): Promise<unknown> {
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'atelier-khimich' }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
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
  return deployed()
}
