import { NextResponse } from 'next/server'
import { person } from '@/content/cv'
import { getDictionary, isLocale } from '@/i18n'
import { askClaude, buildFacts, cannedAnswer, checkRate, clientIp } from '@/lib/ai'

export async function POST(req: Request) {
  const ip = clientIp(req)
  if (!checkRate(`ask:${ip}`, 15, 60_000)) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
  }

  let body: { q?: unknown; question?: unknown; lang?: unknown }
  try {
    body = (await req.json()) as { q?: unknown; question?: unknown; lang?: unknown }
  } catch {
    return NextResponse.json({ error: 'bad_json' }, { status: 400 })
  }

  const raw = typeof body.q === 'string' ? body.q : typeof body.question === 'string' ? body.question : ''
  const q = raw.replace(/\s+/g, ' ').trim().slice(0, 300)
  if (!q) return NextResponse.json({ error: 'empty' }, { status: 400 })

  const lang = typeof body.lang === 'string' && isLocale(body.lang) ? body.lang : 'en'
  const t = await getDictionary(lang)
  const facts = buildFacts(t)

  const prompt = `You are "the atelier", a friendly voice on ${person.name}'s portfolio website. Answer the visitor's question about Mykhailo using ONLY the facts below. If the facts do not cover it, say plainly that it is not in your notes and suggest writing to him at ${person.email}. Never invent facts. Reply in the language of the question, in at most 60 words, warm and concise, plain text without markdown or lists.\n\nFACTS:\n${facts}\n\nQUESTION: ${q}`

  try {
    const answer = await askClaude(prompt, 180)
    if (answer) return NextResponse.json({ answer, source: 'ai' })
  } catch {
    // fall through to grounded fallback
  }

  return NextResponse.json({ answer: cannedAnswer(q), source: 'fallback' })
}
