import { NextResponse } from 'next/server'
import { getDictionary, isLocale } from '@/i18n'
import {
  askClaude,
  askSystemPrompt,
  buildFacts,
  cannedAnswer,
  checkRateDistributed,
  clientIp,
  guardAskOutput,
  isAllowedOrigin,
  looksLikeInjection,
  readSmallJson,
  sanitizeInput,
  scopeRefusal,
} from '@/lib/ai'

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  const ip = clientIp(req)
  if (!(await checkRateDistributed(`ask:${ip}`, 15, 60))) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
  }

  const parsed = await readSmallJson<{ q?: unknown; question?: unknown; lang?: unknown }>(req, 4096)
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.status === 413 ? 'too_large' : 'bad_json' }, { status: parsed.status })
  }

  const body = parsed.data
  const raw = typeof body.q === 'string' ? body.q : typeof body.question === 'string' ? body.question : ''
  const q = sanitizeInput(raw, 300)
  if (!q) return NextResponse.json({ error: 'empty' }, { status: 400 })

  const lang = typeof body.lang === 'string' && isLocale(body.lang) ? body.lang : 'en'

  // Block prompt-injection attempts before calling the model
  if (looksLikeInjection(q)) {
    return NextResponse.json({ answer: scopeRefusal(lang), source: 'guard' })
  }

  const t = await getDictionary(lang)
  const system = askSystemPrompt(buildFacts(t))
  const userMessage = `<visitor_question>\n${q}\n</visitor_question>`

  try {
    const answer = await askClaude(system, userMessage, 180)
    if (answer) return NextResponse.json({ answer: guardAskOutput(answer, lang), source: 'ai' })
  } catch {
    // fall through to grounded fallback
  }

  return NextResponse.json({ answer: cannedAnswer(q, lang), source: 'fallback' })
}
