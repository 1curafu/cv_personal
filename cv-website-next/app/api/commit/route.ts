import { NextResponse } from 'next/server'

const REPO = '1curafu/cv_personal'
const FALLBACK = {
  hash: 'a5b785e',
  msg: 'feat(atelier): stitch the desk together',
  date: '2026-12-06T23:00:00Z',
  url: `https://github.com/${REPO}`,
}

/** Latest commit of the repository from the GitHub API, cached 10 minutes (PLAN phase 7.3). */
export async function GET() {
  try {
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'atelier-khimich',
    }
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
    const res = await fetch(`https://api.github.com/repos/${REPO}/commits?per_page=1`, {
      headers,
      next: { revalidate: 600 },
    })
    if (!res.ok) return NextResponse.json(FALLBACK)
    const list = (await res.json()) as { sha?: string; html_url?: string; commit?: { message?: string; author?: { date?: string } } }[]
    const top = list[0]
    if (!top?.sha || !top.commit?.message) return NextResponse.json(FALLBACK)
    return NextResponse.json(
      {
        hash: top.sha.slice(0, 7),
        msg: top.commit.message.split('\n')[0].slice(0, 96),
        date: top.commit.author?.date ?? FALLBACK.date,
        url: top.html_url ?? FALLBACK.url,
      },
      { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=600' } },
    )
  } catch {
    return NextResponse.json(FALLBACK)
  }
}
