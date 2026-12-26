import { fixedStep } from '@/lib/fixedStep'
import { Pile, type Button, type Scene, type Spec } from '@/lib/buttonPile'
import { snd } from '@/lib/sound'
import { ButtonPainter } from './ButtonPainter'
import { drawGround, ThreadLayer } from './haberdashery'

export type Layers = { ground: HTMLCanvasElement; body: HTMLCanvasElement; thread: HTMLCanvasElement }
export type Mounted = {
  start: () => void
  choose: (names: readonly string[]) => void
  shake: () => void
  /** a tool reached with the keyboard: lit, with a stitched ring */
  focus: (name: string | null) => void
  relayout: (scene: Scene) => void
  setLight: (light: boolean) => void
  /** on screen or not */
  show: (on: boolean) => void
  destroy: () => void
}

/** Puts the pile on the page: canvases, pointer, clock. Throws when there is no WebGL. */
export async function mountButtons(
  layers: Layers,
  specs: readonly Spec[],
  first: Scene,
  opts: {
    still: boolean
    light: boolean
    serif: string
    sans: string
    onHot: (name: string | null) => void
    /** everything has fallen and been read once */
    onFallen: () => void
    /** the GPU is gone and does not come back */
    onGone: () => void
  },
): Promise<Mounted> {
  await Promise.all([document.fonts?.load(`700 60px ${opts.serif}`), document.fonts?.load(`700 14px ${opts.sans}`)]).catch(() => {})
  const { ground, body, thread } = layers
  const pile = new Pile(specs, first, opts.still)
  pile.onKnock = (v, x) => snd.thud(Math.min(0.42, v / 4000), x * pile.scene.u)

  let raf = 0
  let started = false
  let shown = true
  let ring: string | null = null
  // Keep at least one pixel per CSS pixel in motion. Always finish at full resolution.
  let fast = false
  const resolution = () => {
    const { W, H, u } = pile.scene
    const width = fast ? Math.min(ground.width, Math.round(W * u)) : ground.width
    const height = fast ? Math.min(ground.height, Math.round(H * u)) : ground.height
    if (body.width !== width) body.width = width
    if (body.height !== height) body.height = height
  }
  let fallen = opts.still
  let due = fixedStep()

  const size = (s: Scene) => {
    // sharp enough for the lettering, never more than about four million pixels
    const w = s.W * s.u
    const h = s.H * s.u
    const dpr = Math.min(Math.max(1.35, devicePixelRatio || 1), 2.5, Math.sqrt(4e6 / (w * h)))
    for (const c of [ground, thread]) {
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
      c.style.height = `${h}px`
    }
    body.style.height = `${h}px`
    resolution()
    drawGround(ground, s, opts.sans)
  }
  size(first)
  const painter = new ButtonPainter(body, pile.buttons.map(b => b.name), opts.serif, () => wake(), opts.onGone)
  const threads = new ThreadLayer(thread)
  painter.shade = opts.light ? 0.5 : 0.82

  let late = 0
  let last = 0
  const watchPace = (now: number) => {
    const gap = now - last
    last = now
    if (gap > 250 || pile.calm) late = 0
    else late = gap > 35 ? late + 1 : Math.max(0, late - 1)
    if (!fast && late >= 4) {
      fast = true
      resolution()
    } else if (fast && pile.calm) {
      fast = false
      resolution()
    }
  }

  const paint = () => {
    painter.draw(pile)
    threads.draw(pile, ring)
  }
  const frame = (now: number) => {
    raf = 0
    const steps = due(now)
    for (let i = 0; i < steps; i++) pile.step(1 / 60)
    if (steps) {
      watchPace(now)
      paint()
    }
    if (!fallen && pile.t > 3.6) {
      fallen = true
      opts.onFallen()
    }
    if (shown && !document.hidden) raf = requestAnimationFrame(pile.calm ? nap : frame)
  }
  // a pile at rest costs nothing: only the clock for the next glint runs on
  const nap = (now: number) => {
    raf = 0
    const steps = due(now)
    for (let i = 0; i < steps && pile.calm; i++) pile.step(1 / 60)
    if (shown && !document.hidden) raf = requestAnimationFrame(pile.calm ? nap : frame)
  }
  const wake = () => {
    pile.wake()
    if (!started) return
    if (opts.still) {
      pile.settle(30)
      paint()
    } else if (!raf && shown && !document.hidden) {
      due = fixedStep()
      raf = requestAnimationFrame(frame)
    }
  }

  const at = (e: PointerEvent) => {
    const r = body.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * pile.scene.W, y: ((e.clientY - r.top) / r.height) * pile.scene.H }
  }
  const light = (name: string | null) => {
    // the needle's tag says "Drag" only over a button
    if (name === pile.hot) return
    body.dataset.cur = name ? 'drag' : 'none'
    pile.hot = name
    opts.onHot(name)
  }
  // a sewn button comes off only when it is really pulled, not from a tap or the start of a scroll
  let pull: { b: Button; x: number; y: number } | null = null
  const onMove = (e: PointerEvent) => {
    const p = at(e)
    pile.point(p)
    if (pull && Math.hypot(p.x - pull.x, p.y - pull.y) > 14) {
      pile.grab(pull.b)
      pull = null
    }
    if (!pile.held && !pull) light(pile.over(p.x, p.y)?.name ?? null)
    wake()
  }
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    const p = at(e)
    pile.point(p)
    const b = pile.over(p.x, p.y)
    light(b?.name ?? null)
    if (b && !opts.still) {
      if (b.sew) pull = { b, ...p }
      else pile.grab(b)
      body.setPointerCapture(e.pointerId)
      if (e.pointerType !== 'touch') document.documentElement.dataset.cur = 'grab'
    }
    wake()
  }
  const drop = () => {
    pull = null
    if (pile.held) pile.release()
    delete document.documentElement.dataset.cur
    wake()
  }
  // a finger that lets go leaves its button lit; a mouse that leaves does not
  const onLeave = (e: PointerEvent) => {
    if (pile.held || e.pointerType === 'touch') return
    pile.point(null)
    light(null)
    wake()
  }
  const onSeen = () => wake()
  // a GPU crash empties the plain canvases too
  const onGround = () => drawGround(ground, pile.scene, opts.sans)
  const onThread = () => {
    threads.redraw()
    wake()
  }
  ground.addEventListener('contextrestored', onGround)
  thread.addEventListener('contextrestored', onThread)
  body.addEventListener('pointermove', onMove)
  body.addEventListener('pointerdown', onDown)
  body.addEventListener('pointerup', drop)
  body.addEventListener('pointercancel', drop)
  body.addEventListener('lostpointercapture', drop)
  body.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', onSeen)

  return {
    start() {
      if (started) return
      started = true
      wake()
    },
    choose(names) {
      light(null)
      pile.choose(names)
      wake()
    },
    shake() {
      pile.shake()
      wake()
    },
    focus(name) {
      ring = name
      threads.redraw()
      light(name)
      wake()
    },
    relayout(scene) {
      if (scene === pile.scene) return
      pile.relayout(scene)
      size(scene)
      threads.redraw()
      wake()
    },
    setLight(on) {
      painter.shade = on ? 0.5 : 0.82
      wake()
    },
    show(on) {
      shown = on
      if (on) wake()
    },
    destroy() {
      cancelAnimationFrame(raf)
      shown = false
      drop()
      body.removeEventListener('pointermove', onMove)
      body.removeEventListener('pointerdown', onDown)
      body.removeEventListener('pointerup', drop)
      body.removeEventListener('pointercancel', drop)
      body.removeEventListener('lostpointercapture', drop)
      body.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onSeen)
      ground.removeEventListener('contextrestored', onGround)
      thread.removeEventListener('contextrestored', onThread)
      painter.destroy()
    },
  }
}
