import Anthropic from '@anthropic-ai/sdk'
import { fitcheck, person, projects, skills } from '@/content/cv'
import type { Dict } from '@/i18n'

/** Public facts only, built from content/cv.ts and the dictionary (SPEC 9). */
export function buildFacts(t: Dict): string {
  const core = skills.filter(s => s.core).map(s => `${s.name} (${s.level}/5)`).join(', ')
  const more = skills.filter(s => !s.core).map(s => `${s.name} (${s.level}/5)`).join(', ')
  const proj = projects.map((p, i) => `${p.name} (${p.year}; ${p.stack.join(', ')}): ${t.projectsLong[i]}`).join(' | ')
  const tl = t.timeline.map(([date, title, d]) => `${date}: ${title} — ${d}`).join(' | ')
  const edu = t.cvdoc.edu.map(([title, date, d]) => `${title} (${date})${d ? `: ${d}` : ''}`).join(' | ')
  const langs = t.cvdoc.langs.map(([l, v]) => `${l} (${v})`).join(', ')
  return [
    `Name: ${person.name}. Role: ${t.cvdoc.role}. Location: ${person.place}.`,
    `Summary: ${t.cvdoc.summary}`,
    `Startup: ${fitcheck.name} (${fitcheck.site}) — ${t.cvdoc.now.text} (${fitcheck.linesOfCode} lines, Next.js + TypeScript, web + iOS Swift live, Android Kotlin in progress).`,
    `Experience: ${t.cvdoc.exp.title} (${t.cvdoc.exp.date}) — ${t.cvdoc.exp.text}. Secured full internship for 2027/2028; NOT looking for an internship.`,
    `Projects: ${proj}`,
    `Education: ${edu}`,
    `Languages: ${langs}`,
    `Core skills: ${core}. Other skills: ${more}.`,
    `Timeline: ${tl}`,
    `Contact: ${person.email}, ${person.links.linkedin}, ${person.links.github}.`,
    `References: ${t.cvdoc.refs}`,
  ].join('\n')
}

/** Simple per-IP sliding-window rate limiter for API routes. */
const hits = new Map<string, number[]>()

export function checkRate(key: string, limit = 15, windowMs = 60_000, now = Date.now()): boolean {
  const list = (hits.get(key) ?? []).filter(t => now - t < windowMs)
  if (list.length >= limit) {
    hits.set(key, list)
    return false
  }
  list.push(now)
  hits.set(key, list)
  return true
}

export function resetRates() {
  hits.clear()
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for')
  return (fwd ? fwd.split(',')[0] : req.headers.get('x-real-ip') || 'anon').trim()
}

export type TailoredResult = { summary: string; highlights: string[]; order: string[] }

/** Parse and clamp the JSON returned by Claude for /api/tailor. */
export function parseTailored(raw: string): TailoredResult | null {
  try {
    const match = (raw || '').match(/\{[\s\S]*\}/)
    if (!match) return null
    const j = JSON.parse(match[0]) as { summary?: unknown; highlights?: unknown; order?: unknown }
    if (typeof j.summary !== 'string' || !Array.isArray(j.highlights)) return null
    const ids: string[] = projects.map(p => p.slug)
    const order = (Array.isArray(j.order) ? j.order : []).filter((x): x is string => typeof x === 'string' && ids.includes(x))
    for (const id of ids) if (!order.includes(id)) order.push(id)
    const highlights = j.highlights
      .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
      .slice(0, 3)
      .map(h => h.trim().slice(0, 140))
    const summary = j.summary.trim().slice(0, 420)
    return highlights.length && summary ? { summary, highlights, order } : null
  } catch {
    return null
  }
}

/** Grounded fallback for /api/ask when ANTHROPIC_API_KEY is not set yet. */
export function cannedAnswer(q: string): string {
  const s = q.toLowerCase()
  const has = (...w: string[]) => w.some(x => s.includes(x))
  if (has('fitcheck', 'startup', 'фиткек', 'стартап'))
    return 'Fitcheck is his own startup: an AI stylist that builds outfits from the clothes you already own. Web and iOS (Swift) are live, Android (Kotlin) is in progress. About 400k lines of Next.js and TypeScript.'
  if (has('language', 'speak', 'german', 'deutsch', 'язык', 'мов'))
    return 'Ukrainian is his native language. He speaks German, English and Russian at an advanced level, and basic French.'
  if (has('react', 'typescript', 'stack', 'next', 'стек', 'swift', 'kotlin'))
    return 'His core stack is TypeScript, React and Next.js with Supabase and Tailwind, plus Swift (iOS) and Kotlin (Android). He has 2+ years of fullstack experience.'
  if (has('hire', 'available', 'intern', 'job', 'работ', 'ваканс', 'praktik'))
    return `He has secured a full internship at Collana AG for his final IMS year (2027/2028) and is open to interesting projects. Best to write him directly: ${person.email}.`
  if (has('docker', 'kubernetes', 'aws', 'relocat', 'move', 'переезд', 'salary', 'зарплат'))
    return `That is not in my notes. Write to him directly and he will answer: ${person.email}.`
  return `I only know what is on this desk: his projects, Fitcheck, his story and his skills. For anything else, write to him at ${person.email}.`
}

/** Grounded template fallback for /api/tailor when ANTHROPIC_API_KEY is not set yet. */
export function tailTemplate(who: string): TailoredResult {
  const s = who.toLowerCase()
  const has = (...w: string[]) => w.some(x => s.includes(x))
  const H: string[] = []
  if (has('front', 'ui', 'ux', 'design', 'react', 'web')) H.push('Core stack: React, Next.js, TypeScript and Tailwind')
  if (has('back', 'data', 'api', 'full', 'node', 'sql')) H.push('Fullstack work with REST APIs, Supabase, auth and row-level security')
  if (has('mobile', 'ios', 'app', 'swift', 'android', 'kotlin')) H.push('Fitcheck is live on iOS in Swift; the Android app is in progress in Kotlin')
  for (const h of [
    'Founder of Fitcheck, an AI stylist live on web and iOS',
    'Shipped Vela Works, a realtime team task manager on Next.js',
    'Speaks Ukrainian, German, English and Russian, plus basic French',
  ]) {
    if (H.length < 3 && !H.includes(h)) H.push(h)
  }
  const order = has('map', 'travel', 'tour', 'outdoor') ? ['trails', 'vela', 'sky'] : has('weather') ? ['sky', 'vela', 'trails'] : ['vela', 'trails', 'sky']
  return {
    summary: `Fullstack developer with 2+ years in React, TypeScript and Next.js who ships whole products, from the database to the last pixel. Founder of Fitcheck, eager to grow inside a team like ${who}.`,
    highlights: H.slice(0, 3),
    order,
  }
}

let client: Anthropic | null = null

/** Call Claude with the official SDK; returns null when ANTHROPIC_API_KEY is not configured. */
export async function askClaude(prompt: string, maxTokens = 256): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) return null
  if (!client) client = new Anthropic({ apiKey: key })
  const model = process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5-20251001'
  const msg = await client.messages.create({
    model,
    max_tokens: maxTokens,
    messages: [{ role: 'user', content: prompt }],
  })
  const block = msg.content.find(b => b.type === 'text')
  return block && block.type === 'text' ? block.text.trim() : null
}
