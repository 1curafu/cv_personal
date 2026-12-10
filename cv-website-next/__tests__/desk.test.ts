import de from '@/i18n/de'
import en from '@/i18n/en'
import ru from '@/i18n/ru'
import ua from '@/i18n/ua'
import { GROUPS, H, ITEMS, NAV, PNO, W } from '@/components/desk/layout'

describe('desk layout', () => {
  it('lies inside the 3600 × 2400 mat', () => {
    for (const it of ITEMS) {
      expect(it.x).toBeGreaterThanOrEqual(0)
      expect(it.y).toBeGreaterThanOrEqual(0)
      expect(it.x + it.w).toBeLessThanOrEqual(W)
      expect(it.y + (it.h ?? 0)).toBeLessThanOrEqual(H)
    }
  })
  it('frames only things that exist', () => {
    const ids = new Set(ITEMS.map(i => i.id).concat('sheet'))
    for (const g of Object.values(GROUPS)) for (const id of g) expect(ids).toContain(id)
  })
  it('opens something for every clickable item, and nothing for decoration or the fabric canvas', () => {
    for (const it of ITEMS) {
      if (it.decor || it.id === 'cloth') expect(it.open).toBeUndefined()
      else expect(it.open).toBeDefined()
      if (it.open) expect(GROUPS[it.open]).toBeDefined()
    }
  })
  it.each(Object.entries({ en, de, ru, ua }))('names every section and panel in %s', (_, t) => {
    for (const [k] of NAV) expect(t.nav[k]).toBeTruthy()
    for (const k of Object.keys(PNO)) expect(t.pno[k as keyof typeof t.pno]).toBeTruthy()
  })
})
