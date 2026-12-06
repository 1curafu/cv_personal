'use client'

import gsap from 'gsap'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { clamp, fit, flight, zoomAround, type Cam, type Rect } from '@/lib/camera'
import { GROUPS, H, ITEMS, NAV, PNO, THREAD, W, type NavKey, type OpenKey, type PanelKey } from './layout'
import Panel from './Panel'
import { buildStory, finalState, type Story } from '@/components/story/story'
import { takeScroll } from '@/lib/keepScroll'
import { createThrow, type Throw } from './throw'

export type DeskLabels = {
  label: string
  sections: string
  zoom: string
  zin: string
  zout: string
  drag: string
  page: string
  close: string
  nav: Record<NavKey, string>
  pno: Record<PanelKey, string>
  /** Era names and lines for the HUD. */
  eras: string[][]
}

type Props = {
  lang: string
  slugs: string[]
  labels: DeskLabels
  /** Everything lying on the desk (server-rendered). */
  items: ReactNode
  /** The grown page in the middle. */
  sheet: ReactNode
  panels: Record<PanelKey, ReactNode>
  /** The title card over the stage, and the making-of HUD. */
  title: ReactNode
  hud: ReactNode
}

/** Sheet width on the desk; the page itself is one viewport, scaled down to this. */
const SW = 600
/** Height of the browser chrome above the page. */
const CH = 44
/** Minimap scale. */
const MS = 156 / W

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The atelier desk (SPEC 3 and 4): a 3600 × 2400 cutting mat under a camera. Drag to pan,
 * wheel or pinch to zoom, arrows and + − 0 on the keyboard. A click flies straight to the
 * object and opens its panel; polaroids open their project pages.
 */
export default function Desk({ lang, slugs, labels, items, sheet, panels, title, hud }: Props) {
  const router = useRouter()
  const stage = useRef<HTMLElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const sheetEl = useRef<HTMLDivElement>(null)
  const vpEl = useRef<HTMLSpanElement>(null)
  const pctEl = useRef<HTMLSpanElement>(null)
  const tape = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLElement>(null)

  const cam = useRef<Cam>({ x: 0, y: 0, s: 0.4 })
  const view = useRef({ w: 1440, h: 900 })
  const sheetBox = useRef<Rect>({ x: 1500, y: 950, w: SW, h: 400 })
  const flying = useRef(false)
  const tween = useRef<gsap.core.Tween | null>(null)
  const openRef = useRef<PanelKey | null>(null)

  const [open, setOpen] = useState<PanelKey | null>(null)
  /** The last panel opened: it stays on the paper while the panel slides away. */
  const [shown, setShown] = useState<PanelKey | null>(null)
  const [nav, setNav] = useState<NavKey>('overview')
  const [place, setPlace] = useState(labels.nav.overview)
  const [idle, setIdle] = useState(true)
  const [mini, setMini] = useState<{ id: string; r: Rect; a: boolean }[]>([])
  const rootEl = useRef<HTMLDivElement>(null)
  const sized = useRef(false)
  /** The desk takes input only once the story has laid the page on it. */
  const live = useRef(false)
  const story = useRef<Story | null>(null)
  const throwRef = useRef<Throw | null>(null)
  const eraN = useRef(-1)
  const labelsRef = useRef(labels)
  useEffect(() => {
    labelsRef.current = labels
  }, [labels])

  useEffect(() => {
    openRef.current = open
  }, [open])

  const small = () => view.current.w <= 860

  /** Where an item really is (measured, so items without a fixed height count right). */
  const rectOf = useCallback((ids: string[]): Rect => {
    let x0 = Infinity
    let y0 = Infinity
    let x1 = -Infinity
    let y1 = -Infinity
    for (const id of ids) {
      let r: Rect | null = null
      if (id === 'sheet') r = sheetBox.current
      else {
        const el = document.getElementById(`it-${id}`)
        // a thrown thing carries its drag offset in its transform
        if (el) r = { x: el.offsetLeft + Number(gsap.getProperty(el, 'x')), y: el.offsetTop + Number(gsap.getProperty(el, 'y')), w: el.offsetWidth, h: el.offsetHeight }
      }
      if (!r) continue
      x0 = Math.min(x0, r.x)
      y0 = Math.min(y0, r.y)
      x1 = Math.max(x1, r.x + r.w)
      y1 = Math.max(y1, r.y + r.h)
    }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
  }, [])

  const clampCam = useCallback((c: Cam) => clamp(c, view.current, { w: W, h: H }), [])

  /** The whole desk in view. */
  const camDesk = useCallback((): Cam => {
    const { w, h } = view.current
    const s = small() ? Math.min(w / 1250, h / 1500) : Math.min(w / 2900, h / 1850)
    return clampCam({ s, x: w / 2 - 1800 * s, y: h / 2 - (small() ? 1100 : 1180) * s })
  }, [clampCam])

  /** The camera that frames a group beside the open panel (or full screen). */
  const camFor = useCallback(
    (r: Rect, full = false): Cam => {
      const { w, h } = view.current
      const area = full ? { x: 0, y: 64, w, h: h - 64 } : small() ? { x: 0, y: 56, w, h: h * 0.42 - 56 } : { x: 0, y: 70, w: w - 480, h: h - 140 }
      const c = fit(r, area, 0.84)
      c.s = Math.min(c.s, small() ? 1.4 : 1.5)
      return { s: c.s, x: area.x + area.w / 2 - (r.x + r.w / 2) * c.s, y: area.y + area.h / 2 - (r.y + r.h / 2) * c.s }
    },
    [],
  )

  // ---------- drawing the camera
  const loupeT = useRef<ReturnType<typeof setTimeout>>(undefined)
  const navT = useRef(0)
  const nearest = useCallback((): NavKey => {
    const c = cam.current
    if (c.s < camDesk().s * 1.3) return 'overview'
    const cx = (view.current.w / 2 - c.x) / c.s
    const cy = (view.current.h / 2 - c.y) / c.s
    let best: NavKey = 'overview'
    let bd = Infinity
    for (const [k] of NAV) {
      if (k === 'overview') continue
      const r = rectOf(GROUPS[k])
      const d = Math.hypot(r.x + r.w / 2 - cx, r.y + r.h / 2 - cy)
      if (d < bd) {
        bd = d
        best = k
      }
    }
    return best
  }, [camDesk, rectOf])

  const apply = useCallback(() => {
    const c = cam.current
    if (world.current) world.current.style.transform = `translate(${c.x}px,${c.y}px) scale(${c.s})`
    const vp = vpEl.current
    if (vp) {
      vp.style.left = `${(-c.x / c.s) * MS}px`
      vp.style.top = `${(-c.y / c.s) * MS}px`
      vp.style.width = `${(view.current.w / c.s) * MS}px`
      vp.style.height = `${(view.current.h / c.s) * MS}px`
    }
    if (!live.current) return
    if (pctEl.current) pctEl.current.textContent = `${Math.round((c.s / camDesk().s) * 100)}%`
    setIdle(false)
    // while you drag, the tape and the loupe follow a few times a second
    const now = performance.now()
    if (!flying.current && !openRef.current && now - navT.current > 160) {
      navT.current = now
      const k = nearest()
      setNav(k)
      setPlace(labels.nav[k])
    }
    clearTimeout(loupeT.current)
    loupeT.current = setTimeout(() => {
      setIdle(true)
      if (!openRef.current) {
        const k = nearest()
        setNav(k)
        setPlace(labels.nav[k])
      }
    }, 1300)
  }, [camDesk, labels.nav, nearest])

  const stop = () => {
    tween.current?.kill()
    tween.current = null
    flying.current = false
  }

  /** Straight flight (SPEC 3): one progress value, never x, y and scale apart. */
  const flyTo = useCallback(
    (to: Cam, done?: () => void) => {
      stop()
      if (reduced()) {
        Object.assign(cam.current, { ...to })
        apply()
        done?.()
        return
      }
      const f = flight(cam.current, to, view.current)
      const p = { t: 0 }
      flying.current = true
      tween.current = gsap.to(p, {
        t: 1,
        duration: f.duration,
        ease: 'power3.inOut',
        onUpdate: () => {
          Object.assign(cam.current, f.at(p.t))
          apply()
        },
        onComplete: () => {
          Object.assign(cam.current, { ...to })
          apply()
          flying.current = false
          done?.()
        },
      })
    },
    [apply],
  )

  /** Eased move without a flight path (pan momentum, zoom buttons, keys). */
  const ease = useCallback(
    (to: Cam, duration = 0.6) => {
      stop()
      if (reduced()) {
        Object.assign(cam.current, { ...to })
        apply()
        return
      }
      const from = { ...cam.current }
      const p = { t: 0 }
      tween.current = gsap.to(p, {
        t: 1,
        duration,
        ease: 'power3.out',
        onUpdate: () => {
          Object.assign(cam.current, { s: from.s + (to.s - from.s) * p.t, x: from.x + (to.x - from.x) * p.t, y: from.y + (to.y - from.y) * p.t })
          apply()
        },
      })
    },
    [apply],
  )

  const zoomTo = useCallback(
    (sx: number, sy: number, s: number, instant = false) => {
      const lim = Math.max(small() ? 0.2 : 0.3, Math.min(2.2, s))
      const to = clampCam(zoomAround(cam.current, sx, sy, lim))
      if (instant) {
        stop()
        Object.assign(cam.current, to)
        apply()
      } else ease(to)
    },
    [apply, clampCam, ease],
  )

  // ---------- opening things
  const go = useCallback(
    (key: OpenKey | 'overview' | 'replay') => {
      if (key === 'replay') {
        setOpen(null)
        scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' })
        return
      }
      if (key === 'overview') {
        setOpen(null)
        setNav('overview')
        setPlace(labels.nav.overview)
        flyTo(camDesk())
        return
      }
      if (key === 'p0' || key === 'p1' || key === 'p2') {
        const href = `/${lang}/work/${slugs[+key[1]]}`
        router.prefetch(href)
        setOpen(null)
        setNav('work')
        setPlace(labels.nav.work)
        const to = camFor(rectOf(GROUPS[key]), true)
        let gone = false
        const leave = () => {
          if (gone) return
          gone = true
          router.push(href)
        }
        flyTo(to, leave)
        setTimeout(leave, 650)
        return
      }
      const navKey = (key === 'sheet' ? 'overview' : key) as NavKey
      setNav(navKey)
      setPlace(key === 'sheet' ? labels.page : labels.nav[navKey])
      flyTo(camFor(rectOf(GROUPS[key])))
      setOpen(key)
      setShown(key)
    },
    [camDesk, camFor, flyTo, labels.nav, labels.page, lang, rectOf, router, slugs],
  )

  // ---------- the story's HUD and the switch to the live desk
  const setEra = useCallback((n: number, quiet = false) => {
    const r = rootEl.current
    if (!r || (n === eraN.current && !quiet)) return
    eraN.current = n
    const q = (s: string) => r.querySelector<HTMLElement>(s)
    const yc = q('.hud .ycol')
    const mc = q('.hud .mcol')
    const rf = q('.hud .rf')
    if (yc) yc.style.transform = `translateY(${-n}em)`
    if (mc) mc.style.transform = `translateY(${-n * 1.2}em)`
    if (rf) rf.style.transform = `scaleX(${n * 0.2})`
    r.querySelectorAll('.hud .ruler li').forEach((li, i) => li.classList.toggle('on', i <= n))
    const tEl = q('.hud .eraT')
    const dEl = q('.hud .eraD')
    const swap = () => {
      const e = labelsRef.current.eras[n]
      if (tEl) tEl.textContent = e[0]
      if (dEl) dEl.textContent = e[1]
    }
    if (quiet || reduced()) return swap()
    gsap.timeline().to([tEl, dEl], { opacity: 0, y: -10, duration: 0.2 }).add(swap).to([tEl, dEl], { opacity: 1, y: 0, duration: 0.4, stagger: 0.05 })
  }, [])

  const setLive = useCallback(
    (on: boolean) => {
      live.current = on
      throwRef.current?.enable(on)
      const r = rootEl.current
      r?.classList.toggle('live', on)
      if (world.current) world.current.inert = !on
      if (stage.current) {
        if (on) stage.current.dataset.curLabel = labelsRef.current.drag
        else delete stage.current.dataset.curLabel
      }
      if (on) {
        setNav('overview')
        setPlace(labelsRef.current.nav.overview)
        apply()
      } else {
        setOpen(null)
        tween.current?.kill()
        tween.current = null
        flying.current = false
      }
    },
    [apply],
  )

  // a new language re-renders the pages: put the story's classes back
  useEffect(() => {
    story.current?.update()
  }, [lang])

  /** The loupe's little map of what lies where. */
  const refreshMini = useCallback(() => {
    setMini(
      ITEMS.filter(i => !i.decor || i.id === 'tape')
        .map(i => ({ id: i.id, r: rectOf([i.id]), a: i.id === 'fc' }))
        .concat([{ id: 'sheet', r: sheetBox.current, a: true }]),
    )
  }, [rectOf])

  // ---------- size, first frame
  useEffect(() => {
    const size = () => {
      const el = stage.current
      if (!el) return
      const w = innerWidth
      const h = el.clientHeight || innerHeight
      const first = !sized.current
      sized.current = true
      const wasDesk = Math.abs(cam.current.s - camDesk().s) < 1e-3
      view.current = { w, h }
      // the grown page: one viewport plus the browser bar, scaled to SW desk pixels
      const k = SW / w
      const sh = (h + CH) * k
      sheetBox.current = { x: 1800 - SW / 2, y: 1150 - sh / 2, w: SW, h: sh }
      const s = sheetEl.current
      if (s) Object.assign(s.style, { width: `${w}px`, height: `${h + CH}px`, left: `${sheetBox.current.x}px`, top: `${sheetBox.current.y}px`, transform: `scale(${k})` })
      refreshMini()
      if (first) return
      if (live.current) Object.assign(cam.current, wasDesk ? camDesk() : clampCam(cam.current))
      apply()
    }
    size()
    // before the story, which may wake the desk at once (reduced motion, a kept place)
    throwRef.current = createThrow({ onRest: refreshMini, reduced })
    const root = rootEl.current
    if (root && stage.current) {
      const ctx = {
        root,
        stage: stage.current,
        cam: cam.current,
        apply,
        camDesk,
        setEra,
        setLive,
        small,
        camEvo: (f: number) => {
          const { w, h } = view.current
          const area = small() ? { x: w * 0.04, y: 60, w: w * 0.92, h: h - 60 - 236 } : { x: w * 0.33, y: 76, w: w * 0.64, h: h - 120 }
          return fit(sheetBox.current, area, f)
        },
      }
      if (reduced()) finalState(ctx)
      else story.current = buildStory(ctx)
      const y = takeScroll()
      if (y != null) {
        if (story.current) story.current.jump(y)
        else scrollTo({ top: y, behavior: 'instant' })
      }
    }
    root?.classList.add('ready')
    addEventListener('resize', size)
    return () => {
      removeEventListener('resize', size)
      story.current?.kill()
      story.current = null
      throwRef.current?.kill()
      throwRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once; size() reads refs
  }, [])

  // ---------- pan, pinch, wheel
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const ptrs = new Map<number, { x: number; y: number }>()
    let pan: { x: number; y: number; cx: number; cy: number; vx: number; vy: number; t: number; lx: number; ly: number } | null = null
    let pinch: { d: number; s: number } | null = null
    const root = document.documentElement

    const down = (e: PointerEvent) => {
      const t = e.target as Element
      if (!live.current || e.button !== 0 || t.closest('.deskui, .panel, .item[data-open], .sheet, .nopan')) return
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      el.setPointerCapture(e.pointerId)
      stop()
      if (ptrs.size === 1) pan = { x: e.clientX, y: e.clientY, cx: cam.current.x, cy: cam.current.y, vx: 0, vy: 0, t: performance.now(), lx: e.clientX, ly: e.clientY }
      if (ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: cam.current.s }
        pan = null
      }
      root.dataset.cur = 'grab'
    }
    const move = (e: PointerEvent) => {
      if (!ptrs.has(e.pointerId)) return
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinch && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]
        zoomTo((a.x + b.x) / 2, (a.y + b.y) / 2, (pinch.s * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d, true)
        return
      }
      if (!pan) return
      const now = performance.now()
      const dt = Math.max(1, now - pan.t)
      pan.vx = (e.clientX - pan.lx) / dt
      pan.vy = (e.clientY - pan.ly) / dt
      pan.t = now
      pan.lx = e.clientX
      pan.ly = e.clientY
      Object.assign(cam.current, clampCam({ s: cam.current.s, x: pan.cx + e.clientX - pan.x, y: pan.cy + e.clientY - pan.y }))
      apply()
    }
    const up = (e: PointerEvent) => {
      if (!ptrs.has(e.pointerId)) return
      ptrs.delete(e.pointerId)
      if (ptrs.size < 2) pinch = null
      if (ptrs.size === 0) delete root.dataset.cur
      if (pan && ptrs.size === 0) {
        const c = cam.current
        // a flick keeps gliding for a moment
        const still = performance.now() - pan.t > 80
        const to = clampCam({ s: c.s, x: c.x + (still ? 0 : pan.vx * 320), y: c.y + (still ? 0 : pan.vy * 320) })
        pan = null
        if (to.x !== c.x || to.y !== c.y) ease(to, 0.9)
      }
    }
    const wheel = (e: WheelEvent) => {
      if (!live.current || (e.target as Element).closest('.panel, .deskui')) return
      // the page scrolls until the desk fills the screen, and back up from its top edge
      if (Math.abs(el.getBoundingClientRect().top) > 2) return
      const c = cam.current
      const up = e.deltaY < 0 && Math.abs(e.deltaY) > Math.abs(e.deltaX)
      if (!e.ctrlKey && up && c.y >= clampCam({ ...c, y: 1e6 }).y - 1 && scrollY > 0) return
      e.preventDefault()
      if (e.ctrlKey) {
        zoomTo(e.clientX, e.clientY, cam.current.s * Math.exp(-e.deltaY * 0.01), true)
        return
      }
      stop()
      Object.assign(cam.current, clampCam({ s: cam.current.s, x: cam.current.x - e.deltaX, y: cam.current.y - e.deltaY }))
      apply()
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })

    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      delete root.dataset.cur
    }
  }, [apply, clampCam, ease, zoomTo])

  // ---------- keyboard: arrows pan, + and − zoom, 0 shows the whole desk, Esc closes
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key === 'Escape') {
        if (openRef.current) {
          e.preventDefault()
          setOpen(null)
        }
        return
      }
      if (!live.current || t.closest('input, textarea, select, [role="menu"], .panel') || e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.key === 'Enter' || e.key === ' ') && t.matches('.item[data-open]')) {
        e.preventDefault()
        go(t.dataset.open as OpenKey)
        return
      }
      const mv = ({ ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, number[]>)[e.key]
      const { w, h } = view.current
      if (mv) {
        e.preventDefault()
        ease(clampCam({ s: cam.current.s, x: cam.current.x + mv[0] * 180, y: cam.current.y + mv[1] * 180 }), 0.5)
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        zoomTo(w / 2, h / 2, cam.current.s * 1.3)
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault()
        zoomTo(w / 2, h / 2, cam.current.s / 1.3)
      } else if (e.key === '0') {
        e.preventDefault()
        go('overview')
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [clampCam, ease, go, zoomTo])

  // ---------- the tape marker sits under the current section
  useEffect(() => {
    const on = tape.current?.querySelector<HTMLElement>(`[data-go="${nav}"]`)
    const m = mark.current
    if (!on || !m) return
    m.style.transform = `translateX(${on.offsetLeft}px)`
    const t = tape.current?.parentElement
    if (t && t.scrollWidth > t.clientWidth) t.scrollTo({ left: on.offsetLeft - t.clientWidth / 2 + on.offsetWidth / 2, behavior: reduced() ? 'auto' : 'smooth' })
  }, [nav])

  // ---------- clicks on the desk
  const onClick = (e: React.MouseEvent) => {
    const t = e.target as Element
    // letting go of a thrown thing is not a click on it
    if (throwRef.current?.justDragged() && t.closest('.item')) return
    const g = t.closest<HTMLElement>('[data-go]')
    if (g && (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey)) return
    if (g) {
      e.preventDefault()
      go(g.dataset.go as OpenKey)
      return
    }
    const it = t.closest<HTMLElement>('[data-open]')
    if (it) go(it.dataset.open as OpenKey)
  }

  // the finished work shows through the pencil sketch under the pointer
  const onMove = (e: React.PointerEvent) => {
    const ph = (e.target as Element).closest<HTMLElement>('.polaroid .ph')
    if (!ph) return
    const r = ph.getBoundingClientRect()
    const sk = ph.querySelector<HTMLElement>('.sk')
    sk?.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`)
    sk?.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`)
  }

  const closePanel = useCallback(() => {
    setOpen(null)
  }, [])

  return (
    <div ref={rootEl} className="desk">
      <section ref={stage} className="stage" aria-label={labels.label} onClick={onClick} onPointerMove={onMove}>
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          <filter id="rough">
            <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves={2} seed={4} />
            <feDisplacementMap in="SourceGraphic" scale="3.2" />
          </filter>
        </svg>
        <div className="tilt">
          <div ref={world} className="world">
            <div className="mat" aria-hidden="true">
              {Array.from({ length: 13 }, (_, i) => (
                <span key={`c${i}`} className="n" style={{ left: i * 250 + 262, top: 16 }}>
                  {i + 1}
                </span>
              ))}
              {Array.from({ length: 9 }, (_, i) => (
                <span key={`r${i}`} className="n" style={{ left: 20, top: i * 250 + 258 }}>
                  {'ABCDEFGHI'[i]}
                </span>
              ))}
            </div>
            <div ref={sheetEl} className="sheet" data-open="sheet" data-cur-label={labels.page} role="button" tabIndex={0} aria-label={labels.page}>
              {sheet}
            </div>
            <svg className="dthread" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
              <defs>
                <mask id="desk-tmask" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                  <path className="tmask" d={THREAD} fill="none" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
                </mask>
              </defs>
              <path d={THREAD} fill="none" stroke="#B86A47" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="16 9" opacity=".9" mask="url(#desk-tmask)" />
            </svg>
            {items}
          </div>
        </div>
        {title}
        {hud}

        <nav className="deskui tapenav" aria-label={labels.sections}>
          <div ref={tape} className="tp-in">
            {NAV.map(([k, cm]) => (
              <button key={k} type="button" data-go={k} className={k === nav ? 'on' : undefined} aria-current={k === nav ? 'true' : undefined}>
                <b>{cm}</b>
                {labels.nav[k]}
              </button>
            ))}
            <i ref={mark} className="tp-mk" aria-hidden="true" />
          </div>
        </nav>

        <div className={`deskui loupe${idle ? ' idle' : ''}`}>
          <div className="lp-in">
            <p className="lp-name">
              <span>{place}</span>
              <span ref={pctEl}>100%</span>
            </p>
            <div className="lp-body">
              <div>
                <div
                  className="mini"
                  aria-hidden="true"
                  onClick={e => {
                    e.stopPropagation()
                    const r = e.currentTarget.getBoundingClientRect()
                    const wx = (e.clientX - r.left) / MS
                    const wy = (e.clientY - r.top) / MS
                    const c = cam.current
                    flyTo(clampCam({ s: c.s, x: view.current.w / 2 - wx * c.s, y: view.current.h / 2 - wy * c.s }))
                  }}
                >
                  {mini.map(m => (
                    <i key={m.id} className={m.a ? 'a' : undefined} style={{ left: m.r.x * MS, top: m.r.y * MS, width: Math.max(2, m.r.w * MS), height: Math.max(2, m.r.h * MS) }} />
                  ))}
                  <span ref={vpEl} className="vp" />
                </div>
                <div className="lp-z">
                  <button type="button" aria-label={labels.zout} onClick={() => zoomTo(view.current.w / 2, view.current.h / 2, cam.current.s / 1.35)}>
                    −
                  </button>
                  <span>{labels.zoom}</span>
                  <button type="button" aria-label={labels.zin} onClick={() => zoomTo(view.current.w / 2, view.current.h / 2, cam.current.s * 1.35)}>
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Panel open={open} no={shown ? PNO[shown] : ''} title={shown ? labels.pno[shown] : ''} close={labels.close} onClose={closePanel} onGo={go}>
        {shown ? panels[shown] : null}
      </Panel>
    </div>
  )
}
