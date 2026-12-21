import { NextResponse } from 'next/server'
import { getDictionary, isLocale, localeNames } from '@/i18n'
import {
  TAILOR_SHAPE,
  askClaude,
  buildFacts,
  checkRateDistributed,
  clientIp,
  hasDisallowedContactOrUrl,
  isAllowedOrigin,
  looksLikeInjection,
  parseTailored,
  readSmallJson,
  sanitizeInput,
  tailorSystemPrompt,
  tailTemplate,
  teamLabel,
} from '@/lib/ai'

export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 })
  }

  const ip = clientIp(req)
  if (!(await checkRateDistributed(`tailor:${ip}`, 10, 60))) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
  }

  const parsedBody = await readSmallJson<{ who?: unknown; lang?: unknown }>(req, 4096)
  if (!parsedBody.ok) {
    return NextResponse.json({ error: parsedBody.status === 413 ? 'too_large' : 'bad_json' }, { status: parsedBody.status })
  }

  const body = parsedBody.data
  const who = typeof body.who === 'string' ? sanitizeInput(body.who, 80) : ''
  if (!who) return NextResponse.json({ error: 'empty' }, { status: 400 })

  const lang = typeof body.lang === 'string' && isLocale(body.lang) ? body.lang : 'en'

  // Refuse prompt-injection payloads, links and phone numbers with a safe grounded template: this text
  // is printed on his CV. A company may be called by its domain (galaxus.ch), nothing longer.
  if (looksLikeInjection(who) || (hasDisallowedContactOrUrl(who) && !/^[\p{L}\d-]+\.\p{L}{2,6}$/u.test(who))) {
    const team = teamLabel(lang)
    return NextResponse.json({ who: team, ...tailTemplate(team, lang), source: 'guard' })
  }

  const t = await getDictionary(lang)
  const facts = buildFacts(t)
  const system = tailorSystemPrompt(facts, localeNames[lang])
  const userMessage = `<company_or_role>\n${who}\n</company_or_role>`

  try {
    const parsed = parseTailored(await askClaude(system, userMessage, TAILOR_SHAPE), facts)
    if (parsed) return NextResponse.json({ who, ...parsed, source: 'ai' })
  } catch {
    // fall through to grounded template
  }

  return NextResponse.json({ who, ...tailTemplate(who, lang), source: 'fallback' })
}
