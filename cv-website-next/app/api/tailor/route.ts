import { NextResponse } from 'next/server'
import { getDictionary, isLocale, localeNames } from '@/i18n'
import {
  askClaude,
  buildFacts,
  checkRate,
  clientIp,
  looksLikeInjection,
  parseTailored,
  sanitizeInput,
  tailorSystemPrompt,
  tailTemplate,
} from '@/lib/ai'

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

  const who = typeof body.who === 'string' ? sanitizeInput(body.who, 80) : ''
  if (!who) return NextResponse.json({ error: 'empty' }, { status: 400 })

  // Refuse prompt-injection payloads with a safe grounded template
  if (looksLikeInjection(who)) {
    return NextResponse.json({ who: 'your team', ...tailTemplate('your team'), source: 'guard' })
  }

  const lang = typeof body.lang === 'string' && isLocale(body.lang) ? body.lang : 'en'
  const t = await getDictionary(lang)
  const system = tailorSystemPrompt(buildFacts(t), localeNames[lang])
  const userMessage = `<company_or_role>\n${who}\n</company_or_role>`

  try {
    const raw = await askClaude(system, userMessage, 320)
    const parsed = raw ? parseTailored(raw) : null
    if (parsed) return NextResponse.json({ who, ...parsed, source: 'ai' })
  } catch {
    // fall through to grounded template
  }

  return NextResponse.json({ who, ...tailTemplate(who), source: 'fallback' })
}
