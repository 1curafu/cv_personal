import { NextResponse } from 'next/server'
import { getDictionary, isLocale } from '@/i18n'
import {
  ASK_SHAPE,
  askClaude,
  askSystemPrompt,
  buildAskFacts,
  cannedAnswer,
  checkRateDistributed,
  clientIp,
  guardAskOutput,
  hasUnknownYear,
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
  const facts = buildAskFacts(t)
  const userMessage = `<visitor_question>\n${q}\n</visitor_question>`

  try {
    const said = (await askClaude(askSystemPrompt(facts), userMessage, ASK_SHAPE)) as { about?: unknown; answer?: unknown } | null
    // off topic: our own words, never the model's
    if (said?.about === false) return NextResponse.json({ answer: scopeRefusal(lang), source: 'guard' })
    if (said?.about === true && typeof said.answer === 'string' && !hasUnknownYear(said.answer, facts)) {
      return NextResponse.json({ answer: guardAskOutput(said.answer, lang), source: 'ai' })
    }
  } catch {
    // fall through to grounded fallback
  }

  return NextResponse.json({ answer: cannedAnswer(q, lang, t), source: 'fallback' })
}
