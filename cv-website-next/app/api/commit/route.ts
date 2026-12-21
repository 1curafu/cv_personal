import { NextResponse } from 'next/server'

const REPO = '1curafu/cv_personal'

/**
 * Without GitHub: the commit this deployment was built from, which Vercel tells us. Never a
 * made-up one: with no `msg` the desk and the Story panel leave the row out.
 */
function deployed() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA
  const msg = process.env.VERCEL_GIT_COMMIT_MESSAGE?.split('\n')[0].slice(0, 96)
  if (!sha || !msg || /^Merge /.test(msg)) return NextResponse.json({ msg: null })
  return NextResponse.json({ hash: sha.slice(0, 7), msg, url: `https://github.com/${REPO}/commit/${sha}` })
}

/** Latest commit of the repository from the GitHub API, cached 10 minutes (PLAN phase 7.3). */
export async function GET() {
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'atelier-khimich',
    }
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
    const res = await fetch(`https://api.github.com/repos/${REPO}/commits?per_page=10`, {
      headers,
      next: { revalidate: 600 },
    })
    if (!res.ok) return deployed()
    const list = (await res.json()) as { sha?: string; html_url?: string; parents?: unknown[]; commit?: { message?: string; author?: { date?: string } } }[]
    // the last real piece of work, not the merge that carried it
    const top = list.find(c => (c.parents?.length ?? 1) < 2) ?? list[0]
    if (!top?.sha || !top.commit?.message) return deployed()
    return NextResponse.json(
      {
        hash: top.sha.slice(0, 7),
        msg: top.commit.message.split('\n')[0].slice(0, 96),
        date: top.commit.author?.date,
        url: top.html_url ?? `https://github.com/${REPO}`,
      },
      { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=600' } },
    )
  } catch {
    return deployed()
  }
}
