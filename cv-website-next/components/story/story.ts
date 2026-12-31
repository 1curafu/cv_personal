import gsap from 'gsap'
import { restoreScroll } from '@/lib/keepScroll'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { Cam } from '@/lib/camera'

/** Scroll windows of the four wipes, as fractions of the story: [start, end]. */
export const WIN: [number, number][] = [
  [0.15, 0.22],
  [0.29, 0.36],
  [0.43, 0.5],
  [0.67, 0.74],
]

/** Which era the HUD shows at progress p (it switches halfway through a wipe). */
export const eraAt = (p: number) => WIN.filter(w => p >= (w[0] + w[1]) / 2).length
/** Which finished page sits under the wipe at progress p. */
export const pageAt = (p: number) => WIN.filter(w => p >= w[1]).length

/** The Next.js page comes apart along its real components: x, y, rotation per slice. */
const EXP = [
  [-18, -42, -1.4],
  [26, -16, 1.1],
  [-34, 10, -1.8],
  [22, 34, 1.3],
  [-12, 60, -0.9],
]

type Ctx = {
  root: HTMLElement
  stage: HTMLElement
  /** The camera object itself: the timeline tweens it, so it must never be replaced. */
  cam: Cam
  apply: () => void
  /** The camera on the growing page; `f` < 1 is a little further away. */
  camEvo: (f: number) => Cam
  camDesk: () => Cam
  small: () => boolean
  setEra: (n: number, quiet?: boolean) => void
  setLive: (live: boolean) => void
  onWarmCloth?: () => void
  /** A refresh is about to rewind the story under the live desk: remember the camera. */
  onHold: () => void
  /** The live desk is back after a refresh rewound the story: put the camera where it was. */
  onResettle: () => void
}

export type Story = {
  update: () => void
  kill: () => void
  replay: () => void
  jump: (y: number, after?: () => void) => void
  endY: () => number
}

/**
 * The story (SPEC 1 and 3): the stage is pinned for eight screens and one scrubbed
 * timeline grows the page, era by era, then lays it on the desk. Scrolling back up plays
 * it backwards to the title card. Camera tweens are `fromTo` with function values, so a
 * desk move made in between never breaks the way back.
 */
export function buildStory(c: Ctx): Story {
  gsap.registerPlugin(ScrollTrigger)
  const $ = <T extends Element = HTMLElement>(s: string) => c.root.querySelector<T>(s)
  const $$ = <T extends Element = HTMLElement>(s: string) => [...c.root.querySelectorAll<T>(s)]
  const sites = $$('.sheet .site')
  const wipes = sites.slice(1)
  const shots = $$<HTMLImageElement>('.sheet img.sc')
  const stk = $(c.small() ? '.e3 .stk-m' : '.e3 .stk-d')
  const slices = stk ? [...stk.querySelectorAll<HTMLElement>('.sl')] : []
  const ins = $$('.item:not(#it-tape):not(#it-ring) .in')
  const mask = $<SVGPathElement>('.dthread .tmask')
  const tlen = mask?.getTotalLength() ?? 0
  if (mask) mask.style.strokeDasharray = String(tlen)
  /** How far a screenshot can scroll inside its page. */
  const room = (el: HTMLElement | null) => {
    const pg = el?.closest('.pg') as HTMLElement | null
    return el && pg ? -Math.max(0, el.offsetHeight - pg.clientHeight) : 0
  }
  const exf = () => Math.max(0.4, Math.min(1, innerWidth / 1440))

  let shown = -1
  let warmed = false
  const sheetEra = (n: number) => {
    if (n === shown) return
    shown = n
    sites.forEach((el, i) => el.classList.toggle('vis', i === n))
  }
  const at = (p: number) => {
    if (cue.paused() !== (p >= 0.066)) cue.paused(p >= 0.066)
    c.setEra(eraAt(p))
    sheetEra(pageAt(p))
    wipes.forEach((el, i) => el.classList.toggle('wipe', p > WIN[i][0] && p < WIN[i][1]))
    // tailor's chalk marks the real components while the Next.js page comes apart
    sites[3]?.classList.toggle('marked', p > 0.505 && p < 0.61)
    // preload Three.js cloth midway through the story so 3D swatches are ready before landing
    if (!warmed && p > 0.45) {
      warmed = true
      c.onWarmCloth?.()
    }
    // a refresh rewinds the timeline to measure it: the desk sleeps through that
    if (held) return
    // the desk wakes once the animation (not just the scroll) has landed
    const now = p > 0.995
    if (now !== live) {
      live = now
      c.setLive(now)
    }
  }
  let live = false
  /** True while a refresh (resize, turned phone) rewinds the story under the live desk. */
  let held = false

  // keep hidden desk items out of keyboard tab order until the desk wakes
  const worldEl = $<HTMLElement>('.world')
  if (worldEl) worldEl.inert = true

  // refresh scroll distances once the era screenshots finish decoding
  const onShotLoad = () => {
    if (c.root.isConnected) ScrollTrigger.refresh()
  }
  shots.forEach(img => {
    if (!img.complete) img.addEventListener('load', onShotLoad, { once: true })
  })

  c.setEra(0, true)
  sheetEra(0)
  Object.assign(c.cam, c.camEvo(0.9))
  c.apply()
  gsap.set($('.mat'), { opacity: 0 })
  gsap.set($('.sheet'), { autoAlpha: 0 })
  gsap.set($('.hud'), { opacity: 0 })
  gsap.set($('.scrollhint'), { opacity: 0 })

  // the title card arrives on load, before any scrolling
  let scrolled = false
  const lines = $$('.ttl .ln > span')
  document.fonts?.ready.then(() => {
    if (scrolled) return
    gsap.from(lines, { yPercent: 130, duration: 1.3, stagger: 0.12, ease: 'expo.out', delay: 0.05 })
    gsap.from($$('.ttl .k, .ttl .sub'), { opacity: 0, y: 14, duration: 1, stagger: 0.5, ease: 'power3.out', delay: 0.4 })
  })
  const cue = gsap.fromTo($('.ttl .cue'), { scaleY: 0, transformOrigin: '50% 0%' }, { scaleY: 1, duration: 1.4, ease: 'power2.inOut', repeat: -1, repeatDelay: 0.4, yoyo: true, delay: 1.2 })

  const evo = (f: number) => ({ s: () => c.camEvo(f).s, x: () => c.camEvo(f).x, y: () => c.camEvo(f).y })
  const tl = gsap.timeline({
    data: 'story',
    defaults: { ease: 'none' },
    onUpdate() {
      at(this.progress())
    },
    onStart() {
      scrolled = true
      gsap.killTweensOf($$('.ttl .k, .ttl .sub, .ttl .ln > span'))
      gsap.set(lines, { yPercent: 0 })
    },
  })
  // 1. the title card leaves, its lines drift apart
  tl.fromTo($('.ttl .ln:first-child'), { xPercent: 0, opacity: 1 }, { xPercent: -14, opacity: 0, duration: 0.06, ease: 'power2.in' }, 0)
    .fromTo($('.ttl .ln:nth-child(2)'), { xPercent: 0, opacity: 1 }, { xPercent: 14, opacity: 0, duration: 0.06, ease: 'power2.in' }, 0)
    .fromTo($$('.ttl .k, .ttl .sub, .ttl .cue'), { opacity: 1, y: 0 }, { opacity: 0, y: -20, duration: 0.035 }, 0)
    .fromTo($('.ttl'), { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.004 }, 0.062)
    // 2. the 2022 page powers on like an old monitor
    .set($('.sheet'), { autoAlpha: 1 }, 0.045)
    .fromTo($('.sheet'), { clipPath: 'inset(49.6% 0% 49.6% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.035, ease: 'power3.out' }, 0.045)
    .set($('.sheet'), { clipPath: 'none' }, 0.081)
    .fromTo($('.crt'), { opacity: 1 }, { opacity: 0, duration: 0.05 }, 0.05)
    .fromTo($('.hud'), { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: 0.04 }, 0.075)
    .to($('.scrollhint'), { opacity: 1, duration: 0.02 }, 0.09)
    // a slow dolly in across the whole story
    .fromTo(c.cam, evo(0.9), { ...evo(1), duration: 0.74, onUpdate: c.apply }, 0.06)
    // 3. HTML → CSS: a hot terracotta seam paints the styled page across
    .fromTo(wipes[0], { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.07, ease: 'power1.inOut' }, WIN[0][0])
    .fromTo($('.wedge'), { left: '0%', autoAlpha: 1 }, { left: '100%', duration: 0.07, ease: 'power1.inOut' }, WIN[0][0])
    .set($('.wedge'), { autoAlpha: 0 }, WIN[0][1])
    // the first CV scrolls by itself, like someone reading it
    .fromTo(shots[0], { y: 0 }, { y: () => room(shots[0]), duration: 0.055, ease: 'power1.inOut' }, 0.231)
    // 4. CSS → JS: the page reacts outward from its button
    .fromTo(wipes[1], { clipPath: 'circle(0% at 22% 58%)' }, { clipPath: 'circle(140% at 22% 58%)', duration: 0.07, ease: 'power2.in' }, WIN[1][0])
    .fromTo(shots[1], { y: 0 }, { y: () => room(shots[1]), duration: 0.055, ease: 'power1.inOut' }, 0.371)
    // 5. JS → React: rendered top to bottom, taken apart into components and put back
    .fromTo(wipes[2], { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.07, ease: 'steps(14)' }, WIN[2][0])
    .fromTo(slices, { x: 0, y: 0, rotation: 0, scale: 1 }, { x: i => EXP[i][0] * exf(), y: i => EXP[i][1] * exf(), rotation: i => EXP[i][2], scale: 0.95, duration: 0.05, ease: 'power2.out' }, 0.512)
    .to(slices, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.04, ease: 'power2.inOut' }, 0.568)
    .fromTo(stk, { y: 0 }, { y: () => room(stk), duration: 0.056, ease: 'power1.inOut' }, 0.61)
    // 6. React → now: the lights go out from the corner switch, and the cover comes on
    .fromTo(wipes[3], { clipPath: 'circle(0% at 100% 0%)' }, { clipPath: 'circle(150% at 100% 0%)', duration: 0.07, ease: 'power2.inOut' }, WIN[3][0])
    // 7. it lands on the desk
    .to($('.scrollhint'), { opacity: 0, duration: 0.03 }, 0.8)
    .to($('.hud'), { opacity: 0, x: -40, duration: 0.04 }, 0.83)
    .fromTo(c.cam, evo(1), { s: () => c.camDesk().s, x: () => c.camDesk().x, y: () => c.camDesk().y, duration: 0.13, ease: 'power2.inOut', onUpdate: c.apply, immediateRender: false }, 0.85)
    .fromTo($('.tilt'), { rotationX: 0 }, { rotationX: 18, duration: 0.065, ease: 'power1.in' }, 0.85)
    .to($('.tilt'), { rotationX: 0, duration: 0.065, ease: 'power1.out' }, 0.915)
    .fromTo($('.mat'), { opacity: 0 }, { opacity: 1, duration: 0.06 }, 0.86)
    .fromTo($$('#it-tape .in, #it-ring .in'), { opacity: 0 }, { opacity: 1, duration: 0.04 }, 0.9)
    .fromTo(ins, { y: -90, scale: 1.22, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.045, stagger: { amount: 0.06, from: 'random' }, ease: 'power2.out' }, 0.9)
    .fromTo($('#it-fc .ph3d'), { rotateY: 180 }, { rotateY: 0, duration: 0.05, ease: 'power2.inOut' }, 0.93)
    .fromTo(mask, { strokeDashoffset: tlen }, { strokeDashoffset: 0, duration: 0.07 }, 0.92)
    .fromTo($$('.deskui'), { opacity: 0 }, { opacity: 1, duration: 0.02 }, 0.98)

  const st = ScrollTrigger.create({
    trigger: c.stage,
    start: 'top top',
    end: () => `+=${(c.stage.clientHeight || innerHeight) * 11}`,
    pin: true,
    scrub: 1.05,
    animation: tl,
    invalidateOnRefresh: true,
  })

  /**
   * Ends the scrub where it is heading, so the timeline can be set by hand. Never kill it: it is
   * the one tween that ties the scenes to the scroll, and GSAP does not make another.
   */
  const land = () => st.getTween()?.progress(1)

  // the window changed while the desk was awake: go straight back to where the visitor was,
  // or the story would stay rewound and the desk dead
  const onRefreshInit = () => {
    if (!live || held || !c.root.isConnected) return
    held = true
    c.onHold()
  }
  // Hold from the resize itself: a taller window clamps the scroll before the refresh comes.
  // A phone's address bar sliding away does not count: the stage is 100svh and stays as it was.
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
  const boxNow = () => [innerWidth, fine ? innerHeight : 0]
  let box = boxNow()
  let settle: ReturnType<typeof setTimeout> | undefined
  const onResize = () => {
    if (!c.root.isConnected) return
    const now = boxNow()
    if (now[0] === box[0] && now[1] === box[1]) return
    box = now
    if (!live) return
    onRefreshInit()
    // ScrollTrigger refreshes 200 ms after the last resize, but skips some on phones
    clearTimeout(settle)
    settle = setTimeout(() => {
      if (held && c.root.isConnected) ScrollTrigger.refresh()
    }, 450)
  }
  const onRefresh = () => {
    if (!held) return
    if (!c.root.isConnected) {
      held = false
      return
    }
    clearTimeout(settle)
    scrollTo({ top: st.end, behavior: 'instant' })
    land()
    tl.progress(1)
    held = false
    at(1)
    c.setEra(4, true)
    c.onResettle()
  }
  addEventListener('resize', onResize)
  ScrollTrigger.addEventListener('refreshInit', onRefreshInit)
  ScrollTrigger.addEventListener('refresh', onRefresh)

  return {
    /** Redraw after the page re-rendered (a language switch resets the classes). */
    update: () => {
      shown = -1
      at(tl.progress())
      c.setEra(eraAt(tl.progress()), true)
    },
    replay: () => scrollTo({ top: 0, behavior: 'smooth' }),
    endY: () => st.end || (c.stage.clientHeight || innerHeight) * 11,
    /** Straight to a scroll position, without playing the way there. */
    jump: (y: number, after?: () => void) =>
      restoreScroll(y, () => {
        const p = Math.max(0, Math.min(1, (y - st.start) / Math.max(1, st.end - st.start)))
        land()
        tl.progress(p)
        at(p)
        c.setEra(eraAt(p), true)
        after?.()
      }),
    kill: () => {
      held = false
      live = false
      shots.forEach(img => img.removeEventListener('load', onShotLoad))
      clearTimeout(settle)
      removeEventListener('resize', onResize)
      ScrollTrigger.removeEventListener('refreshInit', onRefreshInit)
      ScrollTrigger.removeEventListener('refresh', onRefresh)
      cue.kill()
      st.kill()
      tl.kill()
    },
  }
}

/** No story (reduced motion): the finished page lies on the desk from the start. */
export function finalState(c: Pick<Ctx, 'root' | 'cam' | 'apply' | 'camDesk' | 'setEra' | 'setLive'>) {
  const $ = (s: string) => c.root.querySelector<HTMLElement>(s)
  c.setEra(4, true)
  c.root.querySelectorAll('.sheet .site').forEach((el, i) => el.classList.toggle('vis', i === 4))
  for (const s of ['.ttl', '.hud', '.scrollhint']) {
    const el = $(s)
    if (el) el.style.display = 'none'
  }
  Object.assign(c.cam, c.camDesk())
  c.apply()
  c.setLive(true)
}
