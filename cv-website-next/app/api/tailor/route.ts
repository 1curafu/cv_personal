import { NextResponse } from 'next/server'
import { person } from '@/content/cv'
import { getDictionary, isLocale, localeNames } from '@/i18n'
import { askClaude, buildFacts, checkRate, clientIp, parseTailored, tailTemplate } from '@/lib/ai'

export async function POST(req: Request) {
  const ip = clientIp(req)
  if (!checkRate(`tailor:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
  }

  let body: { who?: unknown; lang?: unknown }
  try {
    body = (await req.json()) as { who?: unknown; lang?: unknown }
  } catch {
    return NextResponse.json({ error: 'bad_json' }, { status: 400 })
  }

  const who = typeof body.who === 'string' ? body.who.replace(/\s+/g, ' ').trim().slice(0, 80) : ''
  if (!who) return NextResponse.json({ error: 'empty' }, { status: 400 })

  const lang = typeof body.lang === 'string' && isLocale(body.lang) ? body.lang : 'en'
  const t = await getDictionary(lang)
  const facts = buildFacts(t)
  const langName = localeNames[lang]

  const prompt = `You tailor a one-page CV for ${person.name} to one reader. The reader is: "${who.replace(/"/g, "'")}".
Use ONLY the facts below. Never invent employers, numbers, dates, skills or experience. If the reader wants something he does not have, focus on the closest true facts instead.
Write in ${langName}. Return only a JSON object, with no markdown and no other text:
{"summary": "two sentences, at most 50 words, on why he fits this reader", "highlights": ["exactly 3 short lines, each at most 14 words, each a true fact that matters to this reader"], "order": ["vela", "trails", "sky", sorted by relevance to the reader]}

FACTS:
${facts}`

  try {
    const raw = await askClaude(prompt, 320)
    const parsed = raw ? parseTailored(raw) : null
    if (parsed) return NextResponse.json({ who, ...parsed, source: 'ai' })
  } catch {
    // fall through to grounded template
  }

  return NextResponse.json({ who, ...tailTemplate(who), source: 'fallback' })
}
