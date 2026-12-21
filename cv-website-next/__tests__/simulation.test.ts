import { fixedStep } from '@/lib/fixedStep'
import { MAX_H, ripple } from '@/lib/ripple'
import { makeBody, step } from '@/lib/physics'

const count = (hz: number, seconds = 2) => {
  const due = fixedStep()
  let n = 0
  for (let i = 0; i <= hz * seconds; i++) n += due((i * 1000) / hz)
  return n
}

describe('fixedStep', () => {
  it('runs about 60 steps a second on any display', () => {
    for (const hz of [30, 60, 90, 120, 144]) {
      expect(count(hz)).toBeGreaterThanOrEqual(119)
      expect(count(hz)).toBeLessThanOrEqual(122)
    }
  })

  it('does not rush after a long pause', () => {
    const due = fixedStep(4)
    due(0)
    expect(due(60_000)).toBe(4)
    expect(due(60_000 + 1000 / 60)).toBe(1)
  })
})

describe('ripple', () => {
  const N = 18
  it('settles flat again, edges and corners included, after many tosses', () => {
    const h = new Float32Array(N * N)
    const v = new Float32Array(N * N)
    for (let toss = 0; toss < 20; toss++) {
      for (let k = 0; k < N * N; k++) v[k] += ((k * 7919) % 13) - 6
      for (let i = 0; i < 10; i++) ripple(h, v, N)
    }
    expect(Math.max(...h.map(Math.abs))).toBeLessThanOrEqual(MAX_H)
    for (let i = 0; i < 600; i++) ripple(h, v, N)
    expect(Math.max(...h.map(Math.abs))).toBeLessThan(0.05)
  })
})

describe('step on fast displays', () => {
  it('a throw lands in the same place at 60 and at 120 Hz', () => {
    const run = (k: number) => {
      const b = makeBody(1500, 1000, 200, 200)
      Object.assign(b, { vx: 20, vy: -8, va: 2, moving: true })
      let t = 0
      while (b.moving && t < 2000) {
        step(b, 3600, 2400, false, k)
        t += k
      }
      return { ...b, t }
    }
    const a = run(1)
    const b = run(0.5)
    expect(b.x).toBeCloseTo(a.x, 0)
    expect(b.y).toBeCloseTo(a.y, 0)
    expect(b.rot).toBeCloseTo(a.rot, 0)
    expect(Math.abs(a.t - b.t)).toBeLessThan(2)
  })
})
