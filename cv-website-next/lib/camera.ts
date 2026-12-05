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
