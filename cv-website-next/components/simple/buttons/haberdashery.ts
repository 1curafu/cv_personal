import { HOLE, type Pile, type Scene } from '@/lib/buttonPile'

const THREAD = '#F3E6CD'

/** One stitch: a thread with a shadow under it and a light along it. */
function stitch(c: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, w: number, color = THREAD) {
  const line = (dx: number, dy: number, width: number, style: string) => {
    c.strokeStyle = style
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x1 + dx, y1 + dy)
    c.lineTo(x2 + dx, y2 + dy)
    c.stroke()
  }
  c.lineCap = 'round'
  line(0.6, 1.8, w + 0.6, 'rgba(20,8,2,.45)')
  line(0, 0, w, color)
  line(0, -w * 0.2, w * 0.3, 'rgba(255,255,255,.5)')
}

/** The strip of terracotta twill with pinked edges, and the tailor's tape the buttons land on. */
export function drawGround(canvas: HTMLCanvasElement, s: Scene, sans: string) {
  const c = canvas.getContext('2d', { willReadFrequently: true })
  if (!c) return
  const k = canvas.width / s.W
  c.setTransform(k, 0, 0, k, 0, 0)
  c.clearRect(0, 0, s.W, s.H)

  const w = Math.round(s.W * 2)
  const h = Math.round((s.bottom - s.top) * 2)
  const cloth = document.createElement('canvas')
  cloth.width = w
  cloth.height = h
  const cc = cloth.getContext('2d')
  if (!cc) return
  const im = cc.createImageData(w, h)
  const d = im.data
  let sd = 7
  const grain = () => (sd = (sd * 16807) % 2147483647) / 2147483647 - 0.5
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const zig = Math.abs(((x / 26) % 1) - 0.5) * 26
      if (y < zig || y > h - zig) continue
      const twill = 0.5 + 0.5 * Math.sin((x + y * 1.1) * 0.82)
      const yarn = 0.5 + 0.5 * Math.sin(x * 1.55) * Math.sin(y * 1.55)
      const fold = Math.sin(x * 0.0041 + 1) * 0.05 + Math.sin(x * 0.0113 + y * 0.004) * 0.035
      const v = (0.7 + twill * 0.2 + yarn * 0.12 + grain() * 0.16 + fold) * (1.06 - (0.22 * y) / h)
      const i = (y * w + x) * 4
      d[i] = 176 * v
      d[i + 1] = 92 * v
      d[i + 2] = 58 * v
      d[i + 3] = 255
    }
  cc.putImageData(im, 0, 0)
  c.save()
  c.shadowColor = 'rgba(0,0,0,.55)'
  c.shadowBlur = 22 * k
  c.shadowOffsetY = 12 * k
  c.drawImage(cloth, 0, s.top, s.W, s.bottom - s.top)
  c.restore()
  for (const y of [s.top + 25, s.bottom - 25]) for (let x = -4; x < s.W; x += 19) stitch(c, x, y, x + 12, y, 2.4, '#EFE0C6')

  const t = s.tape / 30
  const brass = c.createLinearGradient(0, s.floor, 0, s.floor + s.tape)
  brass.addColorStop(0, '#f1cd76')
  brass.addColorStop(0.12, '#dfae4b')
  brass.addColorStop(0.85, '#cf9a38')
  brass.addColorStop(1, '#8f6620')
  c.save()
  c.shadowColor = 'rgba(0,0,0,.5)'
  c.shadowBlur = 12 * k
  c.shadowOffsetY = 6 * k
  c.fillStyle = brass
  c.fillRect(0, s.floor, s.W, s.tape)
  c.restore()
  c.fillStyle = '#2a1a0c'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = `700 ${13 * t}px ${sans}`
  for (let i = 0; i * 6 * t <= s.W; i++) {
    const x = i * 6 * t + 0.5
    c.fillRect(x, s.floor + 1, t, (i % 10 === 0 ? 13 : i % 5 === 0 ? 9 : 5) * t)
    if (i && i % 10 === 0) c.fillText(String(i / 10), x + 11 * t, s.floor + 19 * t)
  }
}

/** Everything the needle does, over the buttons. Redrawn only when some of it has moved. */
export class ThreadLayer {
  private c: CanvasRenderingContext2D | null
  private seen = ''

  constructor(private canvas: HTMLCanvasElement) {
    // on the CPU: it is mostly still, and cannot be lost with the GPU
    this.c = canvas.getContext('2d', { willReadFrequently: true })
  }

  redraw() {
    this.seen = ''
  }

  draw(pile: Pile, ring: string | null) {
    const c = this.c
    if (!c) return
    const { W, H } = pile.scene
    const at = ring ? pile.buttons.find(b => b.name === ring) : undefined
    const sewn = pile.buttons.filter(b => b.sew && b.stitch[0])
    const live = pile.needle || pile.loose.length
    const now = live
      ? ''
      : `${W}|` + [...sewn, ...(at ? [at] : [])].map(b => [b.i, b.x.toFixed(1), b.y.toFixed(1), b.a.toFixed(3), b.lift.toFixed(2)].join()).join(';')
    if (now && now === this.seen) return
    this.seen = now
    const k = this.canvas.width / W
    c.setTransform(k, 0, 0, k, 0, 0)
    c.clearRect(0, 0, W, H)

    for (const s of pile.path) {
      if (s.kind !== 'run') continue
      const end = Math.min(s.x2, s.x1 + s.done)
      for (let x = s.x1; x < end - 2; x += 20) stitch(c, x, s.y, Math.min(x + 12, end), s.y, 3)
    }
    for (const b of sewn) {
      const h = b.r * HOLE
      c.save()
      c.translate(b.x, b.y - b.lift * 5)
      c.rotate(b.a)
      for (const [n, dir] of [[0, 1], [1, -1]] as const) {
        const f = b.stitch[n]
        if (!f) continue
        const y = -h * dir
        for (const o of [-2.6, 0, 2.6]) {
          // three threads side by side, across the direction of the stitch
          const ox = -o * 0.707 * dir
          const oy = o * 0.707
          stitch(c, -h + ox, y + oy, -h + 2 * h * f + ox, y + 2 * h * dir * f + oy, 2.6)
        }
      }
      c.restore()
    }
    for (const l of pile.loose) {
      c.save()
      c.globalAlpha = Math.min(1, l.life * 2)
      c.translate(l.x, l.y)
      c.rotate(l.a)
      stitch(c, -6, 0, 6, 0, 3)
      c.restore()
    }
    if (pile.needle && pile.sewing) this.needle(c, pile.needle, k)
    if (at) {
      c.strokeStyle = '#D28A63'
      c.lineWidth = 2.5
      c.setLineDash([8, 7])
      c.beginPath()
      c.arc(at.x, at.y, at.r + 7, 0, 7)
      c.stroke()
      c.setLineDash([])
    }
  }

  private needle(c: CanvasRenderingContext2D, n: { x: number; y: number; a: number }, k: number) {
    c.save()
    c.translate(n.x, n.y)
    c.rotate(n.a)
    c.shadowColor = 'rgba(0,0,0,.5)'
    c.shadowBlur = 5 * k
    c.shadowOffsetY = 8 * k
    const steel = c.createLinearGradient(0, -3, 0, 3)
    steel.addColorStop(0, '#fff')
    steel.addColorStop(0.45, '#cfd2d4')
    steel.addColorStop(1, '#686b70')
    c.fillStyle = steel
    c.beginPath()
    c.moveTo(118, 0)
    c.quadraticCurveTo(60, -3.4, 6, -3.6)
    c.quadraticCurveTo(-3, 0, 6, 3.6)
    c.quadraticCurveTo(60, 3.4, 118, 0)
    c.fill()
    c.shadowColor = 'transparent'
    c.fillStyle = '#2b1a10'
    c.beginPath()
    c.ellipse(13, 0, 6, 1.4, 0, 0, 7)
    c.fill()
    c.restore()
  }
}
