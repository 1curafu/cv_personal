import { boundsOf, makeBody, shove, step, throwOf, MARGIN } from '@/lib/physics'

const W = 3600
const H = 2400

describe('throwOf', () => {
  it('turns the last samples into a velocity per frame and a spin', () => {
    const v = throwOf(
      [
        { x: 0, y: 0, t: 0 },
        { x: 80, y: 40, t: 80 },
      ],
      90,
    )
    expect(v).not.toBeNull()
    expect(v!.vx).toBeCloseTo(16)
    expect(v!.vy).toBeCloseTo(8)
    expect(v!.va).toBeCloseTo((16 - 8) * 0.05)
  })

  it('a pause before letting go puts the thing down instead of throwing it', () => {
    expect(throwOf([{ x: 0, y: 0, t: 0 }, { x: 80, y: 0, t: 50 }], 400)).toBeNull()
  })

  it('needs two samples and some speed', () => {
    expect(throwOf([{ x: 0, y: 0, t: 0 }], 10)).toBeNull()
    expect(throwOf([{ x: 0, y: 0, t: 0 }, { x: 1, y: 0, t: 100 }], 100)).toBeNull()
  })

  it('caps a wild flick', () => {
    const v = throwOf([{ x: 0, y: 0, t: 0 }, { x: 5000, y: 0, t: 16 }], 16)!
    expect(v.vx).toBe(60)
  })
})

describe('step', () => {
  it('slides, slows down and comes to rest', () => {
    const b = makeBody(1000, 1000, 200, 200)
    Object.assign(b, { vx: 20, moving: true })
    let frames = 0
    while (b.moving && frames < 1000) {
      step(b, W, H)
      frames++
    }
    expect(b.moving).toBe(false)
    expect(frames).toBeLessThan(200)
    // a geometric slide: about vx / (1 − friction)
    expect(b.x).toBeGreaterThan(250)
    expect(b.x).toBeLessThan(320)
  })

  it('never leaves the mat and bounces back with half the speed', () => {
    const b = makeBody(W - 300, 100, 200, 200)
    Object.assign(b, { vx: 50, vy: -50, moving: true })
    for (let i = 0; i < 300; i++) {
      step(b, W, H)
      expect(b.L + b.x).toBeGreaterThanOrEqual(MARGIN)
      expect(b.L + b.x + b.w).toBeLessThanOrEqual(W - MARGIN)
      expect(b.T + b.y).toBeGreaterThanOrEqual(MARGIN)
    }
  })

  it('leaves held and resting bodies alone', () => {
    const b = makeBody(0, 0, 10, 10)
    Object.assign(b, { vx: 10, held: true, moving: true })
    step(b, W, H)
    expect(b.x).toBe(0)
  })
})

describe('shove', () => {
  it('a fast body pushes the one it hits along the shorter overlap', () => {
    const a = makeBody(100, 100, 200, 200)
    const o = makeBody(280, 120, 200, 200)
    Object.assign(a, { vx: 20, moving: true })
    const hit = shove(a, [a, o], 0, () => 0.5)
    expect(hit).toEqual([o])
    expect(o.vx).toBeCloseTo(20 * 0.62 + 1.2)
    expect(a.vx).toBeCloseTo(20 * 0.38)
    expect(o.moving).toBe(true)
  })

  it('does not hit the same body twice in a row', () => {
    const a = makeBody(100, 100, 200, 200)
    const o = makeBody(280, 120, 200, 200)
    Object.assign(a, { vx: 20 })
    shove(a, [a, o], 0, () => 0.5)
    a.vx = 20
    expect(shove(a, [a, o], 100, () => 0.5)).toEqual([])
    expect(shove(a, [a, o], 400, () => 0.5)).toEqual([o])
  })

  it('slow bodies and held bodies are not shoved', () => {
    const a = makeBody(100, 100, 200, 200)
    const o = makeBody(150, 150, 200, 200)
    a.vx = 1
    expect(shove(a, [a, o], 0)).toEqual([])
    a.vx = 20
    o.held = true
    expect(shove(a, [a, o], 0)).toEqual([])
  })
})

it('boundsOf keeps the element inside the margin', () => {
  expect(boundsOf({ L: 500, T: 300, w: 200, h: 100 }, W, H)).toEqual({
    minX: MARGIN - 500,
    maxX: W - MARGIN - 500 - 200,
    minY: MARGIN - 300,
    maxY: H - MARGIN - 300 - 100,
  })
})
