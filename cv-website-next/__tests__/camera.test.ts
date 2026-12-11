import { clamp, fit, flight, zoomAround, type Cam } from '@/lib/camera'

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

describe('fit, clamp and zoomAround', () => {
  const view = { w: 1440, h: 900 }
  const world = { w: 3600, h: 2400 }
  it('fit centres the rectangle in the area', () => {
    const c = fit({ x: 1000, y: 500, w: 400, h: 200 }, { x: 0, y: 0, w: 1440, h: 900 })
    expect(c.s).toBeCloseTo(3.6)
    expect((1200 * c.s + c.x)).toBeCloseTo(720)
    expect((600 * c.s + c.y)).toBeCloseTo(450)
  })
  it('clamp keeps at most 140 px of floor past an edge', () => {
    const c = clamp({ s: 1, x: 900, y: -5000 }, view, world)
    expect(c.x).toBe(140)
    expect(c.y).toBe(900 - 2400 - 140)
  })
  it('clamp centres a desk smaller than the screen', () => {
    const c = clamp({ s: 0.2, x: 0, y: 0 }, view, world)
    expect(c.x).toBeCloseTo((1440 - 720) / 2)
    expect(c.y).toBeCloseTo((900 - 480) / 2)
  })
  it('zoomAround keeps the point under the pointer still', () => {
    const a = { s: 0.5, x: -100, y: 40 }
    const b = zoomAround(a, 600, 300, 1.3)
    expect(((600 - a.x) / a.s)).toBeCloseTo((600 - b.x) / b.s)
    expect(((300 - a.y) / a.s)).toBeCloseTo((300 - b.y) / b.s)
  })
})
