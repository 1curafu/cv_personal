import gsap from 'gsap'
import { snd } from '@/lib/sound'

export type Pt = [number, number]

/** Area of a simple polygon (shoelace formula). */
export function polyArea(pts: Pt[]): number {
  let s = 0
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % pts.length]
    s += a[0] * b[1] - b[0] * a[1]
  }
  return Math.abs(s) / 2
}

/**
 * Split a rectangle `w × h` along the line from `p` to `q` (in local coordinates).
 * Returns the two half-polygons `[A, B]` if the cut cleanly crosses the rectangle
 * (each half at least 8 % of the area, line long enough, not both ends inside).
 */
export function splitRect(w: number, h: number, p: Pt, q: Pt): [Pt[], Pt[]] | null {
  const side = (pt: Pt) => (q[0] - p[0]) * (pt[1] - p[1]) - (q[1] - p[1]) * (pt[0] - p[0])
  const poly: Pt[] = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ]
  const A: Pt[] = []
  const B: Pt[] = []
  for (let i = 0; i < 4; i++) {
    const a = poly[i]
    const b = poly[(i + 1) % 4]
    const sa = side(a)
    const sb = side(b)
    if (sa >= 0) A.push(a)
    if (sa <= 0) B.push(a)
    if (sa * sb < 0) {
      const t = sa / (sa - sb)
      const m: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      A.push(m)
      B.push(m)
    }
  }
  const len = Math.hypot(q[0] - p[0], q[1] - p[1])
  const inside = (pt: Pt) => pt[0] > 0 && pt[0] < w && pt[1] > 0 && pt[1] < h
  if (A.length < 3 || B.length < 3 || polyArea(A) < w * h * 0.08 || polyArea(B) < w * h * 0.08 || len < Math.min(w, h) * 0.6 || (inside(p) && inside(q))) {
    return null
  }
  return [A, B]
}

/**
 * Cut `#it-oldcv` along a screen-space stroke `(x0, y0) → (x1, y1)`.
 * Returns true if the sheet was cut, false if the stroke missed.
 */
export function cutOldCv(
  el: HTMLElement,
  baseRotDeg: number,
  cam: { x: number; y: number; s: number },
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  onCut: () => void,
): boolean {
  const w = el.offsetWidth
  const h = el.offsetHeight
  const gx = Number(gsap.getProperty(el, 'x'))
  const gy = Number(gsap.getProperty(el, 'y'))
  const grot = Number(gsap.getProperty(el, 'rotation'))
  const th = ((baseRotDeg + grot) * Math.PI) / 180
  const cx = el.offsetLeft + gx + w / 2
  const cy = el.offsetTop + gy + h / 2

  const loc = (sx: number, sy: number): Pt => {
    const dx = (sx - cam.x) / cam.s - cx
    const dy = (sy - cam.y) / cam.s - cy
    return [dx * Math.cos(th) + dy * Math.sin(th) + w / 2, -dx * Math.sin(th) + dy * Math.cos(th) + h / 2]
  }

  const p = loc(x0, y0)
  const q = loc(x1, y1)
  const halves = splitRect(w, h, p, q)
  if (!halves) return false

  snd.snip(2)
  onCut()

  const len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
  const nl: Pt = [-(q[1] - p[1]) / len, (q[0] - p[0]) / len]
  const nw: Pt = [nl[0] * Math.cos(th) - nl[1] * Math.sin(th), nl[0] * Math.sin(th) + nl[1] * Math.cos(th)]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!reduced && el.parentNode) {
    halves.forEach((pts, i) => {
      const c = el.cloneNode(true) as HTMLElement
      c.removeAttribute('id')
      c.style.clipPath = `polygon(${pts.map(a => `${a[0].toFixed(1)}px ${a[1].toFixed(1)}px`).join(',')})`
      c.style.pointerEvents = 'none'
      el.parentNode!.appendChild(c)
      gsap.set(c, { x: gx, y: gy, rotation: grot })
      const s = i ? -1 : 1
      gsap
        .timeline({ onComplete: () => c.remove() })
        .to(c, { x: `+=${nw[0] * 60 * s}`, y: `+=${nw[1] * 60 * s}`, rotation: `+=${9 * s}`, duration: 0.7, ease: 'power3.out' })
        .to(c, { y: '+=420', rotation: `+=${30 * s}`, opacity: 0, duration: 1.2, ease: 'power2.in' }, '+=.9')
    })
  }
  el.remove()
  return true
}
