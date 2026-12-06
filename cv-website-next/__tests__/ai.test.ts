/** @jest-environment node */
import { buildFacts, cannedAnswer, checkRate, parseTailored, resetRates, tailTemplate } from '@/lib/ai'
import en from '@/i18n/en'

describe('ai helpers', () => {
  it('buildFacts includes core public facts and excludes private data', () => {
    const f = buildFacts(en)
    expect(f).toContain('Mykhailo Khimich')
    expect(f).toContain('Fitcheck')
    expect(f).toContain('Collana AG')
    expect(f).toContain('Vela Works')
    expect(f).not.toMatch(/\+\d{2}|birthday|birth date|street/i)
  })

  it('checkRate enforces the per-IP limit within the window', () => {
    resetRates()
    expect(checkRate('ip1', 2, 1000, 100)).toBe(true)
    expect(checkRate('ip1', 2, 1000, 200)).toBe(true)
    expect(checkRate('ip1', 2, 1000, 300)).toBe(false)
    expect(checkRate('ip1', 2, 1000, 1200)).toBe(true)
    expect(checkRate('ip2', 2, 1000, 300)).toBe(true)
  })

  it('parseTailored validates JSON and fills missing project slugs', () => {
    const ok = parseTailored('```json\n{"summary":"Fits well.","highlights":["One","Two","Three","Four"],"order":["sky"]}\n```')
    expect(ok).toEqual({
      summary: 'Fits well.',
      highlights: ['One', 'Two', 'Three'],
      order: ['sky', 'vela', 'trails'],
    })
    expect(parseTailored('not json')).toBeNull()
    expect(parseTailored('{"summary":"","highlights":[]}')).toBeNull()
  })

  it('fallbacks return grounded answers', () => {
    expect(cannedAnswer('Tell me about Fitcheck')).toContain('400k')
    const t = tailTemplate('iOS mobile team')
    expect(t.highlights).toHaveLength(3)
    expect(t.highlights[0]).toContain('Swift')
    expect(t.order).toHaveLength(3)
  })
})
