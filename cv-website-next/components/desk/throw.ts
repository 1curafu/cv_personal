import gsap from 'gsap'
import { Draggable } from 'gsap/Draggable'
import { FRAME } from '@/lib/fixedStep'
import { boundsOf, makeBody, shove, step, throwOf, type Body, type Sample } from '@/lib/physics'
import { snd } from '@/lib/sound'
import { H, ITEMS, W } from './layout'

gsap.registerPlugin(Draggable)

export type Throw = {
  /** Input only while the desk is live. */
  enable: (on: boolean) => void
  /** Gravity from phone tilt (mobile DeviceOrientationEvent). */
  setTilt: (x: number, y: number, on: boolean) => void
  /** True right after a drag on this element, so the click that ends it does not open the thing. */
  justDragged: (el?: Element | null) => boolean
  /** Can this element be picked up? (Everything else lets the desk pan under the finger.) */
  owns: (el: Element) => boolean
  /** Let go of whatever is held, without a throw (a second finger landed: it is a pinch). */
  release: () => void
  /** Drop an element from physics (e.g. the old CV after scissors cut it). */
  remove: (el: HTMLElement) => void
  kill: () => void
}

type Opts = {
  /** Something was put down or came to rest (refresh the minimap). */
  onRest: () => void
  /** Something moved (mark night-lamp shadows dirty). */
  onMove?: () => void
  /** No throws and no spin, only pick up and put down (SPEC 3). */
  reduced: () => boolean
}

/**
 * Pick up and throw the loose things on the desk (PLAN phase 6.1): GSAP Draggable for the
 * pointer, `lib/physics` for the slide after letting go. Draggable works through the
 * camera's scale, so `x` and `y` are desk pixels. A click without movement still opens.
 */
export function createThrow({ onRest, onMove, reduced }: Opts): Throw {
  const root = document.documentElement
  const all: { b: Body; el: HTMLElement; d: Draggable }[] = []
  let dragEnd = 0
  let draggedEl: HTMLElement | null = null
  let lastThud = 0
  const tilt = { x: 0, y: 0, on: false }

  const measure = (b: Body, el: HTMLElement) => {
    b.L = el.offsetLeft
    b.T = el.offsetTop
    b.w = el.offsetWidth
    b.h = el.offsetHeight
  }

  for (const it of ITEMS) {
    if (!it.drag) continue
    const el = document.getElementById(`it-${it.id}`)
    if (!el) continue
    const b = makeBody(el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight)
    let hist: Sample[] = []
    const [d] = Draggable.create(el, {
      type: 'x,y',
      zIndexBoost: true,
      minimumMovement: 4,
      // the needle cursor hides the system one; this only matters without it
      cursor: 'grab',
      activeCursor: 'grabbing',
      onPress() {
        b.held = true
        b.moving = false
        hist = []
        measure(b, el)
        this.update()
        this.applyBounds(boundsOf(b, W, H))
      },
      onDragStart() {
        root.dataset.cur = 'grab'
        el.classList.add('held')
        snd.touch()
      },
      onDrag() {
        b.x = this.x
        b.y = this.y
        hist.push({ x: this.x, y: this.y, t: performance.now() })
        if (hist.length > 6) hist.shift()
        onMove?.()
      },
      onRelease() {
        b.held = false
        delete root.dataset.cur
        el.classList.remove('held')
        if (hist.length === 0) return
        b.x = this.x
        b.y = this.y
        const v = reduced() ? null : throwOf(hist, performance.now())
        if (v) Object.assign(b, v, { moving: true })
        else onRest()
      },
      onDragEnd() {
        dragEnd = performance.now()
        draggedEl = el
      },
    })
    d.disable()
    all.push({ b, el, d })
  }

  const bodies = all.map(a => a.b)
  const tick = (_time?: number, delta = FRAME) => {
    const now = performance.now()
    const k = Math.min(3, delta / FRAME)
    let rested = false
    let movedAny = false
    for (const { b, el, d } of all) {
      if (b.held) continue
      if (tilt.on && !reduced()) {
        b.vx += tilt.x * k
        b.vy += tilt.y * k
        b.moving = true
      }
      if (!b.moving) continue
      movedAny = true
      if (step(b, W, H, tilt.on, k) && !tilt.on) {
        d.update()
        rested = true
      }
      const speedBefore = Math.hypot(b.vx, b.vy)
      const hits = shove(b, bodies, now)
      if (hits.length && now - lastThud > 90) {
        snd.thud(Math.min(1, speedBefore / 22))
        lastThud = now
      }
      for (const o of hits) {
        const a = all.find(x => x.b === o)
        if (a) measure(o, a.el)
      }
      gsap.set(el, { x: b.x, y: b.y, rotation: b.rot })
    }
    if (movedAny) onMove?.()
    if (rested) onRest()
  }
  gsap.ticker.add(tick)

  return {
    enable(on) {
      for (const { b, d } of all) {
        if (on) d.enable()
        else {
          d.disable()
          b.moving = false
          b.held = false
        }
      }
      if (!on) tilt.on = false
    },
    setTilt(x, y, on) {
      tilt.x = x
      tilt.y = y
      tilt.on = on
    },
    justDragged: (el?: Element | null) =>
      draggedEl !== null && performance.now() - dragEnd < 300 && (!el || el === draggedEl),
    owns: el => all.some(a => a.el === el),
    release() {
      for (const { b, el, d } of all) {
        if (!b.held) continue
        d.disable()
        d.enable()
        b.held = false
        b.moving = false
        b.x = Number(gsap.getProperty(el, 'x'))
        b.y = Number(gsap.getProperty(el, 'y'))
        el.classList.remove('held')
      }
      delete root.dataset.cur
    },
    remove(el) {
      const i = all.findIndex(a => a.el === el)
      if (i < 0) return
      const [{ b, d }] = all.splice(i, 1)
      d.kill()
      const bi = bodies.indexOf(b)
      if (bi >= 0) bodies.splice(bi, 1)
    },
    kill() {
      gsap.ticker.remove(tick)
      for (const { d } of all) d.kill()
      delete root.dataset.cur
    },
  }
}
