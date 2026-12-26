/**
 * The toolkit as a pile of sewing buttons: where everything lies and how it moves.
 * No DOM and no drawing in here (see components/simple/buttons for that), so it can be tested.
 *
 * Lengths are in "threads", the unit of the approved mockup: 1440 threads across a desktop.
 * `Scene.u` says how many CSS pixels one thread is.
 */

export type Material = 'horn' | 'pearl' | 'brass' | 'wood' | 'enamel'
export const MATERIALS: readonly Material[] = ['horn', 'pearl', 'brass', 'wood', 'enamel']

export type Spec = { name: string; level: number; made?: Material }

export type Scene = {
  /** CSS pixels per thread */
  u: number
  W: number
  H: number
  /** the strip of wool */
  top: number
  bottom: number
  /** where the buttons come to rest */
  floor: number
  /** radius of a button once it is sewn on */
  sewn: number
  /** how many fit next to each other on the strip */
  perRow: number
  /** height of the tape measure they lie on */
  tape: number
}

/**
 * Lays the scene out for a width. `head` is the height of the heading above the strip in CSS
 * pixels, `most` the largest number of buttons one project needs: the strip gets as many rows.
 * `room` is what the window has left for strip, pile and tape: on a desktop all of it is seen at
 * once, first with a lower pile, then with everything a little smaller.
 */
export function sceneFor(width: number, head: number, most: number, room = Infinity): Scene {
  let u = Math.max(0.56, Math.min(1.3, 0.56 + ((width - 430) / 1010) * 0.44))
  const small = width / u < 900
  const sewn = small ? 60 : 72
  const plan = (pit: number) => {
    const W = width / u
    const perRow = Math.max(1, Math.floor((W - 40 + 22) / (sewn * 2 + 22)))
    const rows = Math.max(1, Math.ceil(most / perRow))
    const strip = rows * sewn * 2 + (rows - 1) * 22 + (small ? 80 : 48)
    const tape = 30 * Math.max(1, 0.8 / u)
    const top = head / u
    const floor = top + strip + pit
    return { scene: { u, W, H: floor + tape + 40, top, bottom: top + strip, floor, sewn, perRow, tape }, high: strip + pit + tape }
  }
  if (small) return plan(680).scene
  const LOW = 390
  const pit = Math.max(LOW, Math.min(496, 496 - (plan(496).high - room / u)))
  // twice: the tape gets no thinner than its figures can be read, whatever the scale
  for (let i = 0; i < 2 && plan(pit).high * u > room; i++) u = Math.max(0.56, room / plan(LOW).high)
  return plan(pit).scene
}

const SIZE = [0, 60, 68, 79, 95, 113]

export type Sewn = { x: number; y: number; wait: number }

export type Button = {
  i: number
  name: string
  level: number
  made: number
  /** a steady random number of its own, 0 to 1 */
  seed: number
  base: number
  r: number
  x: number
  y: number
  vx: number
  vy: number
  /** angle in the plane, and its speed */
  a: number
  w: number
  /** tilt out of the plane (axis times angle), and its speed */
  tx: number
  ty: number
  ux: number
  uy: number
  lift: number
  glow: number
  /** how much of the name is engraved, 0 to 1 */
  cut: number
  /** where the glint is on its way around the rim; -1 when there is none */
  run: number
  due: number
  wait: number
  down: boolean
  sew: Sewn | null
  /** the two stitches of the cross, 0 to 1 */
  stitch: [number, number]
  /** inverse weight, and where it was before this small step */
  m: number
  ox: number
  oy: number
  oa: number
}

export type Run = { kind: 'run'; x1: number; x2: number; y: number; len: number; done: number }
export type Cross = { kind: 'cross'; b: Button; n: 0 | 1; x1: number; y1: number; x2: number; y2: number; len: number; done: number }
export type Loose = { x: number; y: number; a: number; w: number; vx: number; vy: number; life: number }
export type Needle = { x: number; y: number; a: number }

type Contact = [a: Button, b: Button | null, nx: number, ny: number, v: number]

/** Distance of a thread hole from the middle, as a share of the radius (on both axes). */
export const HOLE = 0.15
const SUB = 6
const GRAVITY = 2700
const FASTEST = 2600
const SPREAD = 0.75

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export class Pile {
  readonly buttons: Button[]
  path: (Run | Cross)[] = []
  loose: Loose[] = []
  needle: Needle | null = null
  /** the lamp over the desk follows the pointer a little: every glint moves with it */
  lamp: [number, number] = [-0.4, -0.5]
  lampTo: [number, number] = [-0.4, -0.5]
  hot: string | null = null
  /** called for every audible knock: how hard, and where */
  onKnock?: (v: number, x: number) => void
  held: Button | null = null
  /** seconds since the first button fell */
  t = 0
  private chosen: string[] = []
  private grip = { x: 0, y: 0, dx: 0, dy: 0 }
  private pointer: { x: number; y: number } | null = null
  private sewAt = 0
  private seg = 0
  private idle = 0
  private wasHot: string | null = null
  private rest = 0
  /** for how many steps nothing in the pile has really moved */
  private lying = 0
  private k = 1

  constructor(specs: readonly Spec[], public scene: Scene, readonly still = false) {
    // an even mix, so that the large ones do not all land first
    const n = specs.length
    let hop = 7
    while (n % hop === 0) hop++
    const order = specs.map((s, i) => ({ s, at: (i * hop + 3) % n })).sort((a, b) => a.at - b.at)
    this.buttons = order.map(({ s }, i) => {
      const f = Math.sin(i * 91.7 + 3.1) * 43758.5
      const seed = f - Math.floor(f)
      const base = SIZE[clamp(Math.round(s.level), 1, 5)]
      return {
        i, name: s.name, level: s.level, seed, base, r: base,
        made: s.made ? MATERIALS.indexOf(s.made) : i % MATERIALS.length,
        x: 0, y: -base - 40, vx: (seed - 0.5) * 500, vy: 0,
        a: (seed - 0.5) * 5, w: (seed - 0.5) * 9,
        tx: 7 + seed * 6, ty: (seed - 0.5) * 7, ux: 0, uy: 0,
        lift: 0, glow: 1, cut: still ? 1 : 0, run: -1, due: 0,
        wait: i * 0.085, down: false, sew: null, stitch: [0, 0],
        m: 0, ox: 0, oy: 0, oa: 0,
      }
    })
    this.fit()
    this.buttons.forEach((b, i) => {
      b.x = scene.W * (0.104 + ((i * 0.618 + SPREAD) % 1) * 0.792)
      b.r = b.base * this.k
    })
    if (still) this.settle(700)
  }

  /** More buttons are a little smaller: the pile always stays clear of the strip. */
  private fit() {
    const { W, floor, bottom } = this.scene
    const area = this.buttons.reduce((a, b) => a + b.base * b.base * Math.PI, 0)
    this.k = Math.min(1, Math.sqrt(Math.min(390000, W * (floor - bottom) * 0.52) / area))
  }

  settle(steps: number) {
    for (let i = 0; i < steps; i++) this.step(1 / 60)
  }

  /** A new width: everything keeps its place in proportion, sewn buttons get a new one on the strip. */
  relayout(scene: Scene) {
    const old = this.scene
    this.scene = scene
    this.fit()
    for (const b of this.buttons) {
      b.x *= scene.W / old.W
      b.y += scene.floor - old.floor
    }
    this.stir()
    if (this.chosen.length) this.choose(this.chosen, true)
    if (this.still) this.settle(400)
  }

  /** Nothing moves any more: no need to compute or draw. */
  get calm() {
    return this.rest > 30
  }
  wake() {
    this.rest = 0
  }
  /** Something pushes the pile: it has to be computed again. */
  private stir() {
    this.rest = this.lying = 0
  }

  over(x: number, y: number): Button | null {
    let hit: Button | null = null
    for (const b of this.buttons) if (b.wait <= 0 && Math.hypot(b.x - x, b.y - y) < b.r && (!hit || b.sew || (!hit.sew && b.i > hit.i))) hit = b
    return hit
  }

  point(at: { x: number; y: number } | null) {
    this.pointer = at
    if (at) {
      this.grip.x = at.x
      this.grip.y = at.y
      this.lampTo = [-0.4 + (at.x / this.scene.W - 0.5) * 0.5, -0.5 + (at.y / this.scene.H - 0.5) * 0.34]
    }
    this.wake()
  }

  grab(b: Button) {
    if (this.still) return
    if (b.sew) {
      b.sew = null
      b.stitch = [0, 0]
    }
    this.held = b
    this.grip.dx = this.grip.x - b.x
    this.grip.dy = this.grip.y - b.y
    this.stir()
  }
  release() {
    this.held = null
    this.stir()
  }

  shake() {
    if (this.still) return
    for (const b of this.buttons) {
      if (b.sew || b.wait > 0) continue
      b.vy -= 900 + b.seed * 900
      b.vx += (b.seed - 0.5) * 1500
      b.ux += (b.seed - 0.3) * 26
      b.w += (b.seed - 0.5) * 20
    }
    this.stir()
  }

  /** Sews these onto the strip and lets the others go. An empty list takes everything off. */
  choose(names: readonly string[], quick = false) {
    this.chosen = [...names]
    this.stir()
    const { W, top, bottom, sewn, perRow } = this.scene
    const was = this.buttons.filter(b => b.sew)
    const want = this.buttons.filter(b => names.includes(b.name))
    if (!quick)
      for (const s of this.path)
        if (s.kind === 'run')
          for (let x = Math.max(0, s.x1); x < Math.min(W, s.x2, s.x1 + s.done); x += 20)
            this.loose.push({ x: x + 6, y: s.y, a: 0, w: ((x % 7) - 3) * 2, vx: ((x % 11) - 5) * 14, vy: -60 - (x % 90), life: 0.9 })
    this.path = []
    this.needle = null
    for (const b of was) {
      b.stitch = [0, 0]
      if (want.includes(b)) continue
      b.sew = null
      b.vy = -260 - b.seed * 200
      b.vx = (b.seed - 0.5) * 700
      b.ux += 9 + b.seed * 8
      b.w = (b.seed - 0.5) * 14
    }
    const n = want.length
    if (!n) {
      if (this.still) this.settle(400)
      return
    }
    // rows on a narrow strip, as even as they come: seven are four and three
    const rows = Math.ceil(n / perRow)
    const each = Math.ceil(n / rows)
    const gap = Math.min(196, (W - 40 - sewn * 2) / Math.max(1, each - 1))
    const h = sewn * HOLE
    want.sort((a, b) => a.x - b.x)
    for (let r = 0; r < rows; r++) {
      const row = want.slice(r * each, (r + 1) * each)
      const y = (top + bottom) / 2 + (r - (rows - 1) / 2) * (sewn * 2 + 22)
      let x = -40
      row.forEach((b, k) => {
        const cx = W / 2 + (k - (row.length - 1) / 2) * gap
        if (!b.sew) b.ux += 5
        if (this.held === b) this.held = null
        b.sew = { x: cx, y, wait: this.still || quick ? 0 : (r * each + k) * 0.09 }
        b.wait = 0
        this.path.push(
          { kind: 'run', x1: x, x2: cx - sewn - 9, y, len: Math.max(1, cx - sewn - 9 - x), done: 0 },
          { kind: 'cross', b, n: 0, x1: cx - h, y1: y - h, x2: cx + h, y2: y + h, len: h * 2.83, done: 0 },
          { kind: 'cross', b, n: 1, x1: cx - h, y1: y + h, x2: cx + h, y2: y - h, len: h * 2.83, done: 0 },
        )
        x = cx + sewn + 9
      })
      this.path.push({ kind: 'run', x1: x, x2: W + 160, y, len: W + 160 - x, done: 0 })
    }
    this.sewAt = this.still || quick ? 0 : 0.6 + n * 0.09
    this.seg = 0
    this.needle = { x: -40, y: this.path[0].kind === 'run' ? this.path[0].y : 0, a: 0 }
    if (this.still) this.settle(500)
  }

  get sewing() {
    return !!this.needle && this.sewAt <= 0
  }

  step(dt: number) {
    this.t += dt
    const free: Button[] = []
    for (const b of this.buttons) {
      if (b.wait > 0) b.wait -= dt
      else if (!b.sew) {
        b.r += (b.base * this.k - b.r) * Math.min(1, dt * 7)
        free.push(b)
      }
    }
    // names settle in their last tenth of a turn for ages: at some point it is good enough
    const moving = this.held || free.some(b => Math.hypot(b.vx, b.vy) > 14 || Math.abs(b.w) > 0.25 || Math.abs(b.a) > 0.3 || Math.abs(b.r - b.base * this.k) > 0.5)
    this.lying = moving || free.length + this.buttons.filter(b => b.sew).length < this.buttons.length ? 0 : this.lying + 1
    if (this.lying > 45) for (const b of free) b.vx = b.vy = b.w = 0
    else for (let s = 0; s < SUB; s++) this.sub(free, dt / SUB)
    for (const b of free)
      if (Math.hypot(b.vx, b.vy) < 14 && b !== this.held) {
        b.vx *= 0.9
        b.vy *= 0.9
        b.w *= 0.93
        // wedged between others a name may not roll upright: it slips the rest of the way
        if (this.lying <= 45) b.a += ((b.seed - 0.5) * 0.3 - b.a) * dt * 2.2
      }
    this.fly(dt)
    this.look(dt)
    this.stitching(dt)
    this.loose = this.loose.filter(l => {
      l.vy += 1500 * dt
      l.x += l.vx * dt
      l.y += l.vy * dt
      l.a += l.w * dt
      return (l.life -= dt) > 0
    })
    const busy =
      this.held || this.needle || this.loose.length ||
      Math.abs(this.lampTo[0] - this.lamp[0]) + Math.abs(this.lampTo[1] - this.lamp[1]) > 0.004 ||
      this.buttons.some(b => b.wait > 0 || b.cut < 1 || b.run > -1 || b.due > 0 || Math.hypot(b.vx, b.vy) > 6 || Math.abs(b.w) > 0.05 || Math.abs(b.ux) + Math.abs(b.uy) > 0.02)
    this.rest = busy ? 0 : this.rest + 1
  }

  /** One small step for the loose ones: move, push apart, rub, bounce. */
  private sub(free: Button[], h: number) {
    const { W, floor } = this.scene
    for (const b of free) {
      b.m = 1 / (b.r * b.r)
      if (b === this.held) {
        b.vx = clamp((this.grip.x - this.grip.dx - b.x) * 20, -3200, 3200)
        b.vy = clamp((this.grip.y - this.grip.dy - b.y) * 20, -3200, 3200)
        b.m *= 0.06
      } else b.vy += GRAVITY * h
      // weighted at the bottom: a name always rolls upright
      b.w += (-Math.sin(b.a / 2) * 170 - b.w * 5) * h
      b.ox = b.x
      b.oy = b.y
      b.oa = b.a
      b.x += b.vx * h
      b.y += b.vy * h
      b.a += b.w * h
      if (Math.abs(b.a) > Math.PI) {
        const turn = Math.sign(b.a) * Math.PI * 2
        b.a -= turn
        b.oa -= turn
      }
    }
    const hits: Contact[] = []
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < free.length; i++) {
        const a = free[i]
        for (let j = i + 1; j < free.length; j++) {
          const b = free[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const R = (a.r + b.r) * 0.965
          const q = dx * dx + dy * dy
          if (q >= R * R || q < 0.01) continue
          const d = Math.sqrt(q)
          const nx = dx / d
          const ny = dy / d
          if (!it) hits.push([a, b, nx, ny, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny])
          apart(a, b, nx, ny, R - d)
        }
        const wall = (nx: number, ny: number, pen: number, v: number) => {
          if (pen <= 0) return
          if (!it) hits.push([a, null, nx, ny, v])
          apart(a, null, nx, ny, pen)
        }
        wall(0, 1, a.y + a.r - floor, a.vy)
        wall(-1, 0, 8 - a.x + a.r, -a.vx)
        wall(1, 0, a.x + a.r - W + 8, a.vx)
      }
    }
    for (const b of free) {
      b.vx = ((b.x - b.ox) / h) * 0.9995
      b.vy = ((b.y - b.oy) / h) * 0.9995
      const sp = Math.hypot(b.vx, b.vy)
      if (sp > FASTEST) {
        b.vx *= FASTEST / sp
        b.vy *= FASTEST / sp
      }
      b.w = clamp((b.a - b.oa) / h, -30, 30)
    }
    for (const [a, b, nx, ny, v] of hits) {
      a.down = true
      if (b) b.down = true
      if (v < 130) continue
      if (v > 420) this.onKnock?.(v, a.x)
      const now = (a.vx - (b ? b.vx : 0)) * nx + (a.vy - (b ? b.vy : 0)) * ny
      const j = Math.max(0, now + v * 0.3) / (a.m + (b ? b.m : 0))
      // every knock also rocks the button out of the plane
      const k = Math.min(v, 1500) * 0.0032
      a.vx -= nx * j * a.m
      a.vy -= ny * j * a.m
      a.ux += ny * k
      a.uy -= nx * k
      if (b) {
        b.vx += nx * j * b.m
        b.vy += ny * j * b.m
        b.ux -= ny * k
        b.uy += nx * k
      }
    }
  }

  /** The chosen ones fly to their place on the strip. */
  private fly(dt: number) {
    for (const b of this.buttons) {
      if (!b.sew || (b.sew.wait -= dt) > 0) continue
      b.vx += ((b.sew.x - b.x) * 120 - b.vx * 17.5) * dt
      b.vy += ((b.sew.y - b.y) * 120 - b.vy * 17.5) * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.w += (-Math.sin(b.a) * 90 - b.w * 13) * dt
      b.a += b.w * dt
      b.r += (this.scene.sewn - b.r) * Math.min(1, dt * 7)
    }
  }

  /** Tilt, light and lettering. */
  private look(dt: number) {
    const { hot, pointer } = this
    if (!this.still) {
      // now and then a glint runs over the whole pile
      this.idle += dt
      if (this.idle > 9) {
        this.idle = 0
        for (const b of this.buttons) b.due = 0.01 + (b.x / this.scene.W) * 1.5
      }
      if (hot !== this.wasHot) {
        const b = this.buttons.find(b => b.name === hot)
        if (b) {
          b.run = -0.12
          this.idle = 0
        }
        this.wasHot = hot
      }
    }
    for (const b of this.buttons) {
      if (b.wait > 0) continue
      if ((b.down || b.sew) && b.cut < 1) b.cut = Math.min(1, b.cut + dt / 0.95)
      if (b.due > 0 && (b.due -= dt) <= 0) {
        b.due = 0
        if (b.run <= -1) b.run = -0.12
      }
      if (b.run > -1 && (b.run += dt * 1.05) > 1.15) b.run = -1

      const up = b === this.held || b.name === hot
      let gx = 0
      let gy = 0
      if (b.name === hot && pointer) {
        gx = (-(pointer.y - b.y) / b.r) * 0.3
        gy = ((pointer.x - b.x) / b.r) * 0.3
        if (Math.hypot(gx, gy) > 0.32) gx = gy = 0
      }
      const far = Math.hypot(b.tx, b.ty) > 1.6
      const pull = far ? 16 : 95
      const drag = far ? 5.2 : 9
      b.ux += ((gx - b.tx) * pull - b.ux * drag) * dt
      b.uy += ((gy - b.ty) * pull - b.uy * drag) * dt
      b.tx += b.ux * dt
      b.ty += b.uy * dt
      const ease = Math.min(1, dt * 11)
      const flying = b.sew && Math.hypot(b.sew.x - b.x, b.sew.y - b.y) > 24
      b.lift += ((flying ? 1 : up ? 0.55 : 0) - b.lift) * ease
      const glow = up ? 1.13 : this.chosen.length && !this.chosen.includes(b.name) ? 0.76 : 1
      b.glow += (glow - b.glow) * ease
    }
    for (const i of [0, 1] as const) this.lamp[i] += (this.lampTo[i] - this.lamp[i]) * Math.min(1, dt * 5)
  }

  /** The needle runs along the strip and crosses the holes of every button on its way. */
  private stitching(dt: number) {
    const n = this.needle
    if (!n || (this.sewAt -= dt) > 0) return
    // two rows take twice the thread, not twice the time
    const rows = this.path.filter(s => s.kind === 'run' && s.x1 < 0).length
    let go = dt * 2100 * Math.max(1, rows * 0.8)
    while (go > 0 && this.seg < this.path.length) {
      const s = this.path[this.seg]
      const slow = s.kind === 'cross' ? 6.5 : 1
      const d = Math.min(go, (s.len - s.done) * slow)
      s.done += d / slow
      go -= d
      const f = s.done / s.len
      let to = 0
      if (s.kind === 'cross') {
        // one that was pulled off in the meantime stays off
        if (s.b.sew) s.b.stitch[s.n] = f
        n.x = s.x1 + (s.x2 - s.x1) * f
        n.y = s.y1 + (s.y2 - s.y1) * f - Math.sin(f * Math.PI) * 26
        to = (s.n ? -0.75 : 0.7) * (1 - f)
      } else {
        n.x = s.x1 + (s.x2 - s.x1) * f
        n.y = s.y + Math.sin(s.done * 0.16) * 4
      }
      n.a += (to - n.a) * 0.3
      if (s.done >= s.len - 0.01) {
        this.seg++
        if (s.kind === 'cross' && s.n && s.b.sew && !this.still) s.b.run = -0.12
      }
    }
    if (this.seg >= this.path.length) this.needle = null
  }
}

/** Pushes two buttons (or one and a wall) apart along the normal and lets them rub. */
function apart(a: Button, b: Button | null, nx: number, ny: number, pen: number) {
  const wa = a.m
  const wb = b ? b.m : 0
  // never more than a little at a time: deep overlaps ease out instead of shooting apart
  const push = Math.min(pen, 5) / (wa + wb)
  a.x -= nx * push * wa
  a.y -= ny * push * wa
  if (b) {
    b.x += nx * push * wb
    b.y += ny * push * wb
  }
  const tx = -ny
  const ty = nx
  let rel = (a.x - a.ox) * tx + (a.y - a.oy) * ty + (a.a - a.oa) * a.r
  if (b) rel -= (b.x - b.ox) * tx + (b.y - b.oy) * ty - (b.a - b.oa) * b.r
  const rub = clamp(rel / (3 * wa + 3 * wb), -0.13 * push, 0.13 * push)
  a.x -= rub * wa * tx
  a.y -= rub * wa * ty
  a.a -= (rub * 2 * wa) / a.r
  if (b) {
    b.x += rub * wb * tx
    b.y += rub * wb * ty
    b.a -= (rub * 2 * wb) / b.r
  }
}
