import { madeOf, skills, usedIn } from '../content/cv'
import { Pile, sceneFor } from '../lib/buttonPile'

const MOST = Math.max(...madeOf.map(p => p.tools.length))
const run = (p: Pile, seconds: number) => p.settle(Math.round(seconds * 60))
const rest = (p: Pile) => {
  for (let i = 0; i < 60 * 25 && !p.calm; i++) p.step(1 / 60)
}

/** Everyone on the page, nobody inside another, the pile clear of the strip. */
function expectTidy(p: Pile) {
  const { W, floor, bottom } = p.scene
  const loose = p.buttons.filter(b => !b.sew)
  for (const b of loose) {
    expect(b.x).toBeGreaterThan(b.r - 6)
    expect(b.x).toBeLessThan(W - b.r + 6)
    expect(b.y + b.r).toBeLessThan(floor + 6)
    expect(b.y - b.r).toBeGreaterThan(bottom)
    expect(Math.hypot(b.vx, b.vy)).toBeLessThan(40)
    for (const o of loose) if (o.i > b.i) expect(Math.hypot(o.x - b.x, o.y - b.y)).toBeGreaterThan((o.r + b.r) * 0.9)
  }
}

describe.each([360, 402, 768, 1100, 1440, 1920, 2560])('the button pile at %i px', width => {
  const scene = sceneFor(width, 160, MOST)

  it('falls, settles and can be read', () => {
    const p = new Pile(skills, scene)
    run(p, 7)
    expectTidy(p)
    for (const b of p.buttons) {
      expect(b.cut).toBe(1)
      expect(Math.abs(b.a)).toBeLessThan(0.6)
      expect(Math.hypot(b.tx, b.ty)).toBeLessThan(0.3)
    }
  })

  it('sews every project onto the strip and lets go again', () => {
    const p = new Pile(skills, scene)
    run(p, 4)
    for (const { tools } of madeOf) {
      p.choose(tools)
      run(p, 7)
      const sewn = p.buttons.filter(b => b.sew)
      expect(sewn.map(b => b.name).sort()).toEqual([...tools].sort())
      for (const b of sewn) {
        expect(b.stitch).toEqual([1, 1])
        expect(b.x - b.r).toBeGreaterThan(0)
        expect(b.x + b.r).toBeLessThan(scene.W)
        expect(b.y - b.r).toBeGreaterThan(scene.top)
        expect(b.y + b.r).toBeLessThan(scene.bottom)
      }
      for (const a of sewn) for (const b of sewn) if (a.i < b.i) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r)
      expect(p.needle).toBeNull()
      expectTidy(p)
    }
    p.choose([])
    run(p, 5)
    expect(p.buttons.some(b => b.sew)).toBe(false)
    expectTidy(p)
  })

  it('stands still at once with reduced motion', () => {
    const p = new Pile(skills, scene, true)
    expectTidy(p)
    p.choose(madeOf[0].tools)
    expect(p.buttons.filter(b => b.sew).every(b => b.stitch[1] === 1 && Math.abs(b.x - b.sew!.x) < 2)).toBe(true)
  })
})

describe.each([[1280, 640], [1440, 780], [1728, 900], [1800, 929], [1920, 970], [2560, 1300]])('in a window of %i × %i', (width, height) => {
  const head = 165
  const foot = 90
  const scene = sceneFor(width, head, MOST, height - head - foot)

  it('strip, pile and tape are all seen at once', () => {
    expect((scene.floor + scene.tape) * scene.u).toBeLessThanOrEqual(height - foot + 1)
    const p = new Pile(skills, scene)
    run(p, 7)
    expectTidy(p)
    for (const { tools } of madeOf) {
      p.choose(tools)
      rest(p)
      expectTidy(p)
    }
  })
})

describe('the button pile', () => {
  it('survives shaking, throwing, a new width and many more tools', () => {
    const many = [...skills, ...Array.from({ length: 14 }, (_, i) => ({ name: `Tool ${i}`, level: (i % 5) + 1 }))]
    const p = new Pile(many, sceneFor(1440, 160, MOST))
    run(p, 6)
    for (let i = 0; i < 4; i++) {
      p.shake()
      run(p, 0.3)
    }
    const b = p.buttons[0]
    p.point({ x: b.x, y: b.y })
    p.grab(b)
    p.point({ x: 5000, y: -5000 })
    run(p, 0.4)
    p.release()
    p.relayout(sceneFor(402, 220, MOST))
    run(p, 8)
    expectTidy(p)
    for (const b of p.buttons) expect(Number.isFinite(b.x + b.y + b.a + b.tx + b.ty)).toBe(true)
  })

  it('goes to sleep, and a button pulled off the strip falls down', () => {
    const p = new Pile(skills, sceneFor(1440, 160, MOST))
    p.choose(madeOf[0].tools)
    run(p, 8)
    const b = p.buttons.find(b => b.sew)!
    p.point({ x: b.x, y: b.y })
    expect(p.over(b.x, b.y)).toBe(b)
    p.grab(b)
    p.release()
    run(p, 4)
    expect(b.sew).toBeNull()
    expect(b.y).toBeGreaterThan(p.scene.bottom)
    p.point(null)
    let calm = false
    for (let i = 0; i < 60 * 12 && !calm; i++) {
      p.step(1 / 60)
      calm = p.calm
    }
    expect(calm).toBe(true)
  })
})

describe('what a project is made of', () => {
  it('names only tools that exist, and at least one per project', () => {
    const names = skills.map(s => s.name)
    for (const p of madeOf) {
      expect(p.tools.length).toBeGreaterThan(0)
      for (const t of p.tools) {
        expect(names).toContain(t)
        expect(usedIn(t)).toContain(p.key)
      }
    }
  })
})
