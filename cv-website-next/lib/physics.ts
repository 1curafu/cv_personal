/**
 * Thrown things on the desk (SPEC 4, PLAN phase 6.1): they slide, spin, bounce off the
 * edge of the mat and shove their neighbours. Pure functions, ported from the mockup's
 * `physTick` and `makeDrag`, so the desk only moves elements and the maths is tested.
 * Units: desk pixels, velocities per 60 fps frame.
 */

export type Body = {
  /** Resting place of the element (offsetLeft / offsetTop) and its size. */
  L: number
  T: number
  w: number
  h: number
  /** Drag offset (GSAP x, y) and the extra spin from throws, in degrees. */
  x: number
  y: number
  rot: number
  vx: number
  vy: number
  va: number
  moving: boolean
  held: boolean
  hitBy?: Body
  hitAt?: number
}

export type Sample = { x: number; y: number; t: number }

/** How far from the edge of the mat things stop. */
export const MARGIN = 40
/** Friction per frame for sliding and for spin. */
export const FRICTION = 0.935
export const SPIN_FRICTION = 0.9
/** Speed (px per frame) below which a thing rests. */
const REST = 0.06
/** Fastest throw, so a wild flick does not cross the whole desk in a blink. */
const MAX_V = 60
/** Only a fast thing shoves its neighbours. */
const SHOVE = 1.4

export function makeBody(L: number, T: number, w: number, h: number): Body {
  return { L, T, w, h, x: 0, y: 0, rot: 0, vx: 0, vy: 0, va: 0, moving: false, held: false }
}

const cap = (v: number) => Math.max(-MAX_V, Math.min(MAX_V, v))

/**
 * The throw from the last pointer samples (oldest first): velocity per frame and a spin
 * that follows the direction. A pause before letting go (no sample in the last 80 ms)
 * means the thing was put down, not thrown.
 */
export function throwOf(hist: Sample[], now: number): { vx: number; vy: number; va: number } | null {
  if (hist.length < 2) return null
  const a = hist[0]
  const z = hist[hist.length - 1]
  if (now - z.t > 80) return null
  const dt = Math.max(16, z.t - a.t)
  const vx = cap(((z.x - a.x) / dt) * 16)
  const vy = cap(((z.y - a.y) / dt) * 16)
  if (Math.hypot(vx, vy) < 0.5) return null
  return { vx, vy, va: (vx - vy) * 0.05 }
}

/** Drag limits (GSAP bounds) that keep the element on the mat. */
export function boundsOf(b: Pick<Body, 'L' | 'T' | 'w' | 'h'>, W: number, H: number) {
  return { minX: MARGIN - b.L, maxX: W - MARGIN - b.L - b.w, minY: MARGIN - b.T, maxY: H - MARGIN - b.T - b.h }
}

export const rectOfBody = (b: Body) => ({ x: b.L + b.x, y: b.T + b.y, w: b.w, h: b.h })

/**
 * One frame for one body: move, bounce off the edges (losing half the speed), slow down.
 * `k` is the length of the frame in 60 Hz frames (0.5 on a 120 Hz display): the slide is
 * summed exactly, so a throw lands in the same place on every screen.
 * Returns true if it came to rest this frame.
 */
export function step(b: Body, W: number, H: number, tilting = false, k = 1): boolean {
  if (b.held || !b.moving) return false
  const f = FRICTION ** k
  const g = (1 - f) / (1 - FRICTION)
  const sf = SPIN_FRICTION ** k
  let x = b.x + b.vx * g
  let y = b.y + b.vy * g
  const lim = boundsOf(b, W, H)
  if (x < lim.minX) {
    x = lim.minX
    b.vx = Math.abs(b.vx) * 0.5
  } else if (x > lim.maxX) {
    x = lim.maxX
    b.vx = -Math.abs(b.vx) * 0.5
  }
  if (y < lim.minY) {
    y = lim.minY
    b.vy = Math.abs(b.vy) * 0.5
  } else if (y > lim.maxY) {
    y = lim.maxY
    b.vy = -Math.abs(b.vy) * 0.5
  }
  b.x = x
  b.y = y
  b.rot += (b.va * (1 - sf)) / (1 - SPIN_FRICTION)
  b.vx *= f
  b.vy *= f
  b.va *= sf
  if (!tilting && Math.hypot(b.vx, b.vy) < REST && Math.abs(b.va) < 0.01) {
    b.moving = false
    b.vx = b.vy = b.va = 0
    return true
  }
  return false
}

/**
 * A fast body hands most of its speed to the things it hits, along the shorter overlap.
 * `rnd` is injectable for tests. Returns the bodies that were hit.
 */
export function shove(b: Body, all: Body[], now: number, rnd: () => number = Math.random): Body[] {
  const hit: Body[] = []
  if (Math.hypot(b.vx, b.vy) <= SHOVE) return hit
  const r = rectOfBody(b)
  for (const o of all) {
    if (o === b || o.held) continue
    if (o.hitBy === b && now - (o.hitAt ?? 0) < 250) continue
    const q = rectOfBody(o)
    const ox = Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x)
    const oy = Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y)
    if (ox <= 0 || oy <= 0) continue
    if (ox < oy) {
      const s = Math.sign(q.x + q.w / 2 - (r.x + r.w / 2)) || 1
      o.vx += b.vx * 0.62 + s * 1.2
      b.vx *= 0.38
    } else {
      const s = Math.sign(q.y + q.h / 2 - (r.y + r.h / 2)) || 1
      o.vy += b.vy * 0.62 + s * 1.2
      b.vy *= 0.38
    }
    o.va += (rnd() - 0.5) * 0.9
    b.va += (rnd() - 0.5) * 0.6
    o.moving = true
    o.hitBy = b
    o.hitAt = now
    hit.push(o)
  }
  return hit
}
