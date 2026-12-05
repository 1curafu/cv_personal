import { flight, type Cam } from '@/lib/camera'

const view = { w: 1440, h: 900 }
const screenOf = (c: Cam, wx: number, wy: number) => [wx * c.s + c.x, wy * c.s + c.y]

describe('flight', () => {
  const cases: [string, Cam, Cam][] = [
    ['far, zooming in', { x: -200, y: -100, s: 0.49 }, { x: -2400, y: -900, s: 1.3 }],
    ['far, zooming out', { x: -2400, y: -900, s: 1.41 }, { x: -150, y: -60, s: 0.49 }],
    ['short, same zoom', { x: -300, y: -200, s: 0.92 }, { x: -700, y: -250, s: 0.92 }],
  ]

  it.each(cases)('%s: starts and ends exactly', (_, a, b) => {
    const f = flight(a, b, view)
    expect(f.at(0)).toEqual(a)
    expect(f.at(1)).toEqual(b)
  })

  it.each(cases)('%s: the target comes straight, never sideways or back', (_, a, b) => {
    const f = flight(a, b, view)
    // the world point that ends in the middle of the screen
    const wx = (view.w / 2 - b.x) / b.s
    const wy = (view.h / 2 - b.y) / b.s
    const pts = Array.from({ length: 101 }, (_, i) => screenOf(f.at(i / 100), wx, wy)).map(([x, y]) => [
      x - view.w / 2,
      y - view.h / 2,
    ])
    const [sx, sy] = pts[0]
    const L = Math.hypot(sx, sy)
    let prev = Infinity
    for (const [x, y] of pts) {
      const d = Math.hypot(x, y)
      expect(d).toBeLessThanOrEqual(prev + 0.5) // never moves away from the middle
      prev = d
      if (L > 1) expect(Math.abs(x * sy - y * sx) / L).toBeLessThan(1) // on the straight line
    }
  })

  it('keeps the duration between 0.55 and 1.1 s', () => {
    for (const [, a, b] of cases) {
      const { duration } = flight(a, b, view)
      expect(duration).toBeGreaterThanOrEqual(0.55)
      expect(duration).toBeLessThanOrEqual(1.1)
    }
  })
})
