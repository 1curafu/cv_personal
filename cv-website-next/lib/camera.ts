/**
 * Desk camera math (SPEC 3). The world is drawn with
 * `transform: translate(x px, y px) scale(s)`, so a world point (wx, wy) is on screen at
 * (wx·s + x, wy·s + y).
 */
export type Cam = { x: number; y: number; s: number }

export type Flight = {
  /** Camera at progress t (0 to 1, already eased). */
  at: (t: number) => Cam
  /** Suggested duration in seconds. */
  duration: number
}

/**
 * A straight flight from `a` to `b` (feedback of 5 Dec 2026: the old flight swung to the
 * side and came back). The world point in the middle of the screen moves on a straight
 * line, the scale changes evenly in log space, and a long trip lifts the camera a little.
 * Never tween x, y and s separately: that is what made the view swing.
 */
export function flight(a: Cam, b: Cam, view: { w: number; h: number }): Flight {
  const fx = view.w / 2
  const fy = view.h / 2
  const ax = (fx - a.x) / a.s
  const ay = (fy - a.y) / a.s
  const bx = (fx - b.x) / b.s
  const by = (fy - b.y) / b.s
  const l0 = Math.log(a.s)
  const l1 = Math.log(b.s)
  const dist = Math.hypot(bx - ax, by - ay) * Math.min(a.s, b.s)
  const lift = Math.min(0.12, dist / 10000)
  const duration = Math.min(1.1, 0.55 + dist / 2600 + Math.abs(l1 - l0) * 0.25)
  const at = (t: number): Cam => {
    if (t >= 1) return { ...b }
    if (t <= 0) return { ...a }
    const s = Math.exp(l0 + (l1 - l0) * t) * (1 - lift * Math.sin(Math.PI * t))
    return { s, x: fx - (ax + (bx - ax) * t) * s, y: fy - (ay + (by - ay) * t) * s }
  }
  return { at, duration }
}

export type Rect = { x: number; y: number; w: number; h: number }

/** The camera that shows rectangle `r` (desk pixels) centred in screen area `a`, filling a share `f` of it. */
export function fit(r: Rect, a: Rect, f = 1): Cam {
  const s = Math.min((a.w * f) / r.w, (a.h * f) / r.h)
  return { s, x: a.x + a.w / 2 - (r.x + r.w / 2) * s, y: a.y + a.h / 2 - (r.y + r.h / 2) * s }
}

/**
 * Keeps the desk on screen: at most `pad` px of empty floor shows past an edge, and a desk
 * smaller than the screen is centred.
 */
export function clamp(c: Cam, view: { w: number; h: number }, world: { w: number; h: number }, pad = 140): Cam {
  const ws = world.w * c.s
  const hs = world.h * c.s
  const x = ws + pad * 2 < view.w ? (view.w - ws) / 2 : Math.min(pad, Math.max(view.w - ws - pad, c.x))
  const y = hs + pad * 2 < view.h ? (view.h - hs) / 2 : Math.min(pad, Math.max(view.h - hs - pad, c.y))
  return { s: c.s, x, y }
}

/** Zoom to scale `s` keeping the desk point under screen point (sx, sy) where it is. */
export function zoomAround(c: Cam, sx: number, sy: number, s: number): Cam {
  const wx = (sx - c.x) / c.s
  const wy = (sy - c.y) / c.s
  return { s, x: sx - wx * s, y: sy - wy * s }
}
