'use client'

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { clamp, fit, flight, zoomAround, type Cam, type Rect } from '@/lib/camera'
import { GROUPS, H, isProject, ITEMS, NAV, PNO, THREAD, W, type NavKey, type OpenKey, type PanelKey } from './layout'
import LampCord from './LampCord'
import Panel from './Panel'
import { cutOldCv } from './scissors'
import { ART } from '@/components/simple/drawings'
import { buildStory, finalState, type Story } from '@/components/story/story'
import { useToast } from '@/components/ui/Toast'
import { FROM_KEY } from '@/components/work/ProjectBack'
import { FLIP_KEY } from '@/components/work/ProjectFlip'
import {
  clearDeskSnapshot,
  markPolaroidDone,
  readDonePolaroids,
  saveDeskSnapshot,
  takeDeskSnapshot,
  takeReverseFlip,
} from '@/lib/deskState'
import { FRAME } from '@/lib/fixedStep'
import { pageHash, rememberRoute, setHash } from '@/lib/hash'
import { cancelRestoreScroll, clearKeepScroll, takeScroll } from '@/lib/keepScroll'
import { snd } from '@/lib/sound'
import { createThrow, type Throw } from './throw'

const Cloth = dynamic(() => import('@/components/cloth/Cloth'), { ssr: false })

type NudgeKey = 'fc' | 'work' | 'cv' | 'contact' | 'skills' | 'ask'
const NUDGE_ORDER: NudgeKey[] = ['fc', 'work', 'cv', 'contact', 'skills', 'ask']
const TOUR_STOPS: ('fc' | 'work' | 'cv' | 'contact')[] = ['fc', 'work', 'cv', 'contact']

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
  hints: string[]
  guide: {
    tag: string
    skip: string
    phone: string[]
    wheel: string[]
    tour: string[]
    nudge: Record<NudgeKey, string>
  }
  sc: { hand: string; done: string; old: string; draw: string; miss: string; cut: string }
  y2k: { on: string; off: string; mq: string }
  cord: { light: string; dark: string }
}

type Props = {
  lang: string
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

/** Firefox can report lines or pages. Some browsers already swap the axes for Shift. */
function wheelPixels(e: WheelEvent, w: number, h: number) {
  const mode = e.deltaMode
  const sideways = e.shiftKey && !e.ctrlKey && !e.deltaX
  return {
    x: (sideways ? e.deltaY : e.deltaX) * (mode === 1 ? 16 : mode === 2 ? w : 1),
    y: (sideways ? 0 : e.deltaY) * (mode === 1 ? 16 : mode === 2 ? h : 1),
  }
}

const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The atelier desk (SPEC 3 and 4): a 3600 × 2400 cutting mat under a camera. Drag to pan,
 * Shift + wheel to pan sideways, Ctrl + wheel or pinch to zoom, arrows and + − 0 on the keyboard. A click flies straight to the
 * object and opens its panel; polaroids open their project pages.
 */
export default function Desk({ lang, labels, items, sheet, panels, title, hud }: Props) {
  const router = useRouter()
  const toast = useToast()
  const { resolvedTheme } = useTheme()
  const stage = useRef<HTMLElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const sheetEl = useRef<HTMLDivElement>(null)
  const vpEl = useRef<HTMLSpanElement>(null)
  const pctEl = useRef<HTMLSpanElement>(null)
  const tape = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLElement>(null)
  const lampI = useRef<HTMLElement>(null)
  const cutLine = useRef<SVGLineElement>(null)
  const nudgeSvg = useRef<SVGSVGElement>(null)
  const tourCap = useRef<HTMLDivElement>(null)
  const tourBar = useRef<HTMLElement>(null)
  const tourText = useRef<HTMLParagraphElement>(null)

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
  const printed = useRef(false)
  const printing = useRef(false)
  const scOn = useRef(false)
  const nightRef = useRef(true)
  const lampPos = useRef({ x: 720, y: 380, tx: 720, ty: 380 })
  // The spot follows the pointer every frame. Re-light the meshes and shadows together once it settles.
  const light = useRef({ x: 1800, y: 1100 })
  const wakeLamp = useRef<(() => void) | null>(null)
  const visited = useRef(new Set<string>())
  const hintsOn = useRef(false)
  const nudgeOn = useRef(false)
  const nudges = useRef(0)
  const idleT = useRef<ReturnType<typeof setTimeout>>(undefined)
  const tourOn = useRef(false)
  const tourTl = useRef<{ kill: () => void } | null>(null)
  const hintsT = useRef<ReturnType<typeof setTimeout>>(undefined)
  const mvT = useRef<ReturnType<typeof setTimeout>>(undefined)
  const leaveT = useRef<ReturnType<typeof setTimeout>>(undefined)
  const commitTyped = useRef(false)
  const y2kBuf = useRef('')
  /** Counts what the visitor asked for, so a slow answer (the printer) knows it is late. */
  const asked = useRef(0)
  /** The last press turned into a pan of the desk: its click opens nothing. */
  const panned = useRef(false)
  const [tourStep, setTourStep] = useState<{ i: number; text: string } | null>(null)
  const [clothHost, setClothHost] = useState<HTMLElement | null>(null)
  const eraN = useRef(-1)
  const labelsRef = useRef(labels)
  useEffect(() => {
    labelsRef.current = labels
  }, [labels])

  // sync .night on .desk with next-themes
  useEffect(() => {
    const night = resolvedTheme !== 'light'
    nightRef.current = night
    rootEl.current?.classList.toggle('night', night)
    wakeLamp.current?.()
  }, [resolvedTheme])

  useEffect(() => {
    openRef.current = open
    rootEl.current?.classList.toggle('p-open', open !== null)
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
    (r: Rect, full = false, maxS?: number): Cam => {
      const { w, h } = view.current
      const area = full ? { x: 0, y: 64, w, h: h - 64 } : small() ? { x: 0, y: 56, w, h: h * 0.42 - 56 } : { x: 0, y: 70, w: w - 480, h: h - 140 }
      const c = fit(r, area, 0.84)
      c.s = Math.min(c.s, maxS ?? (small() ? 1.4 : 1.5))
      return { s: c.s, x: area.x + area.w / 2 - (r.x + r.w / 2) * c.s, y: area.y + area.h / 2 - (r.y + r.h / 2) * c.s }
    },
    [],
  )

  // ---------- drawing the camera
  const loupeT = useRef<ReturnType<typeof setTimeout>>(undefined)
  const navT = useRef(0)
  const nearest = useCallback((): { key: NavKey; label: string } => {
    const c = cam.current
    if (c.s < camDesk().s * 1.3) return { key: 'overview', label: labelsRef.current.nav.overview }
    const cx = (view.current.w / 2 - c.x) / c.s
    const cy = (view.current.h / 2 - c.y) / c.s
    let bestKey: NavKey = 'overview'
    let bestLabel = labelsRef.current.nav.overview
    let bd = Infinity
    for (const [k] of NAV) {
      if (k === 'overview') continue
      const r = rectOf(GROUPS[k])
      const d = Math.hypot(r.x + r.w / 2 - cx, r.y + r.h / 2 - cy)
      if (d < bd) {
        bd = d
        bestKey = k
        bestLabel = labelsRef.current.nav[k]
      }
    }
    const sr = sheetBox.current
    if (Math.hypot(sr.x + sr.w / 2 - cx, sr.y + sr.h / 2 - cy) < bd) {
      bestKey = 'overview'
      bestLabel = labelsRef.current.page
    }
    return { key: bestKey, label: bestLabel }
  }, [camDesk, rectOf])

  const apply = useCallback(() => {
    const c = cam.current
    const wEl = world.current
    if (wEl) {
      wEl.style.transform = `translate(${c.x}px,${c.y}px) scale(${c.s})`
      if (live.current) {
        wEl.classList.add('mv')
        clearTimeout(mvT.current)
        mvT.current = setTimeout(() => {
          wEl.classList.remove('mv')
          wakeLamp.current?.()
        }, 180)
      }
    }
    if (!live.current) return
    const vp = vpEl.current
    if (vp) {
      vp.style.transform = `translate(${(-c.x / c.s) * MS}px,${(-c.y / c.s) * MS}px)`
      vp.style.width = `${(view.current.w / c.s) * MS}px`
      vp.style.height = `${(view.current.h / c.s) * MS}px`
    }
    const pct = `${Math.round((c.s / camDesk().s) * 100)}%`
    if (pctEl.current && pctEl.current.textContent !== pct) pctEl.current.textContent = pct
    setIdle(false)
    // while you drag, the tape and the loupe follow a few times a second
    const now = performance.now()
    if (!flying.current && !openRef.current && now - navT.current > 160) {
      navT.current = now
      const n = nearest()
      setNav(n.key)
      setPlace(n.label)
    }
    clearTimeout(loupeT.current)
    loupeT.current = setTimeout(() => {
      setIdle(true)
      if (!openRef.current) {
        const n = nearest()
        setNav(n.key)
        setPlace(n.label)
      }
    }, 1300)
  }, [camDesk, nearest])

  const stop = () => {
    tween.current?.kill()
    tween.current = null
    flying.current = false
  }

  /** Straight flight (SPEC 3): one progress value, never x, y and scale apart. */
  const flyTo = useCallback(
    (to: Cam, done?: () => void, duration?: number) => {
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
        duration: duration ?? f.duration,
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

  /** Printer prints the CV sheet (SPEC 4, PLAN phase 6.2), then resolves. */
  const printCV = useCallback((who?: string): Promise<void> => {
    const pr = document.querySelector<HTMLElement>('#it-printer .printer')
    const cvp = document.querySelector<HTMLElement>('#it-printer .cvp')
    if (!pr || !cvp) return Promise.resolve()
    if (who !== undefined) {
      const f = cvp.querySelector<HTMLElement>('.for')
      if (f) f.textContent = who
    }
    if (printed.current && who === undefined) return Promise.resolve()
    if (printing.current) return Promise.resolve()
    const again = printed.current
    printed.current = true
    printing.current = true
    pr.classList.add('busy')
    snd.print()
    return new Promise(res => {
      if (reduced()) {
        gsap.set(cvp, { y: 0, yPercent: 0 })
        pr.classList.remove('busy')
        printing.current = false
        res()
        return
      }
      const tl = gsap.timeline({
        onComplete: () => {
          pr.classList.remove('busy')
          printing.current = false
          snd.rustle(0.3)
          res()
        },
      })
      if (again) tl.to(cvp, { y: 0, yPercent: -100, duration: 0.45, ease: 'power2.in' })
      else gsap.set(cvp, { y: 0, yPercent: -100 })
      tl.to(cvp, { y: 0, yPercent: 0, duration: 2.4, ease: 'steps(18)' })
    })
  }, [])

  const focusOld = useCallback(() => {
    if (!document.getElementById('it-oldcv')) return
    const r = rectOf(['oldcv'])
    const { w, h } = view.current
    const a = small() ? { x: 0, y: 70, w, h: h - 150 } : { x: 0, y: 80, w, h: h - 180 }
    const c = fit(r, a, 0.62)
    c.s = Math.min(c.s, 1.2)
    c.x = a.x + a.w / 2 - (r.x + r.w / 2) * c.s
    c.y = a.y + a.h / 2 - (r.y + r.h / 2) * c.s
    flyTo(c)
  }, [flyTo, rectOf])

  const toggleScissors = useCallback(
    (on?: boolean) => {
      const next = on ?? !scOn.current
      scOn.current = next
      document.body.classList.toggle('scissors', next)
      const sc = document.getElementById('it-scissors')
      if (sc) sc.style.opacity = next ? '0.2' : '1'
      if (next) {
        snd.snip()
        focusOld()
        toast(document.getElementById('it-oldcv') ? labelsRef.current.sc.hand : labelsRef.current.sc.done)
      }
    },
    [focusOld, toast],
  )

  const nudgeOff = useCallback(() => {
    if (!nudgeOn.current) return
    nudgeOn.current = false
    const svg = nudgeSvg.current
    if (!svg) return
    if (reduced()) {
      svg.classList.remove('on')
      svg.innerHTML = ''
      return
    }
    gsap.to(svg, {
      opacity: 0,
      duration: 0.4,
      onComplete: () => {
        svg.classList.remove('on')
        svg.innerHTML = ''
      },
    })
  }, [])

  const eraseHints = useCallback(() => {
    if (!hintsOn.current) return
    hintsOn.current = false
    try {
      localStorage.setItem('atelier-hints', '1')
    } catch {}
    const c = document.getElementById('desk-chalk')
    if (!c) return
    snd.erase()
    if (reduced()) {
      c.remove()
      return
    }
    gsap.to(c, { opacity: 0, y: 8, duration: 0.8, ease: 'power2.in', onComplete: () => c.remove() })
  }, [])

  const showHints = useCallback(() => {
    try {
      if (localStorage.getItem('atelier-hints')) return
    } catch {}
    if (hintsOn.current || document.getElementById('desk-chalk') || !world.current) return
    hintsOn.current = true
    const lb = labelsRef.current
    const mob = small()
    const list = [
      { d: 'M1392 452 C 1470 488, 1620 490, 1702 446 M1676 432 l27 14 -25 16 M1418 434 l-27 17 28 12', t: mob ? lb.guide.phone[0] : lb.hints[0], t2: mob ? lb.guide.phone[1] : lb.hints[4], x: 1360, y: 366 },
      ...(!mob ? [{
        d: 'M1550 730 Q1526 782 1638 788 M1616 770 l23 18 -25 13',
        t: lb.guide.wheel[0], t2: lb.guide.wheel[1], x: 1540, y: 660,
      }] : []),
      { d: 'M2700 1380 C 2690 1420, 2650 1440, 2598 1452 M2622 1432 l-26 20 30 6', t: lb.hints[1], t2: lb.hints[2], x: 2640, y: 1316 },
      { d: 'M1918 1918 C 1898 1940, 1872 1946, 1850 1940 M1872 1924 l-23 15 24 10', t: lb.hints[3], t2: '', x: 1926, y: 1908 },
    ]
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    world.current.insertAdjacentHTML(
      'beforeend',
      `<svg class="chalk" id="desk-chalk" viewBox="0 0 ${W} ${H}" aria-hidden="true">${list
        .map(h => `<g><path d="${h.d}" pathLength="1"/><text x="${h.x}" y="${h.y}">${esc(h.t)}${h.t2 ? `<tspan x="${h.x + 30}" dy="46">${esc(h.t2)}</tspan>` : ''}</text></g>`)
        .join('')}</svg>`,
    )
    const root = document.getElementById('desk-chalk')
    if (!root) return
    if (reduced()) {
      root.querySelectorAll<SVGPathElement>('path').forEach(p => (p.style.strokeDashoffset = '0'))
      root.querySelectorAll<SVGTextElement>('text').forEach(t => (t.style.opacity = '0.85'))
      return
    }
    const tl = gsap.timeline({ delay: 0.3 })
    snd.chalk()
    root.querySelectorAll('g').forEach((g, i) => {
      tl.to(g.querySelector('path'), { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' }, i * 0.55).fromTo(
        g.querySelector('text'),
        { opacity: 0, x: -10 },
        { opacity: 0.85, x: 0, duration: 0.6, ease: 'expo.out' },
        i * 0.55 + 0.3,
      )
    })
  }, [])

  const nudgeTo = useCallback(
    (key: NudgeKey) => {
      const svg = nudgeSvg.current
      if (!svg) return
      const { w: vw, h: vh } = view.current
      const r = rectOf(GROUPS[key])
      const c = cam.current
      const sx = c.x + (r.x + r.w / 2) * c.s
      const sy = c.y + (r.y + r.h * 0.2) * c.s
      const m = 70
      const tx = Math.max(m, Math.min(vw - m, sx))
      const ty = Math.max(90, Math.min(vh - 120, sy))
      const dx = vw / 2 - tx
      const dy = vh / 2 - ty
      const d = Math.hypot(dx, dy) || 1
      const len = Math.min(150, d * 0.7)
      const x0 = tx + (dx / d) * len
      const y0 = ty + (dy / d) * len
      const mx = (x0 + tx) / 2 - (dy / d) * 30
      const my = (y0 + ty) / 2 + (dx / d) * 30
      const ang = Math.atan2(ty - my, tx - mx)
      const hx = tx - Math.cos(ang) * 6
      const hy = ty - Math.sin(ang) * 6
      const wing = (s: number) => `${hx - Math.cos(ang + s) * 20},${hy - Math.sin(ang + s) * 20}`
      const label = labelsRef.current.guide.nudge[key]
      const left = x0 > vw * 0.6
      const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
      svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`)
      svg.innerHTML = `<path pathLength="1" d="M${x0},${y0} Q${mx},${my} ${hx},${hy} M${wing(0.5)} L${hx},${hy} L${wing(-0.5)}"/><text x="${x0 + (left ? -10 : 10)}" y="${y0 + (dy > 0 ? 34 : -16)}" text-anchor="${left ? 'end' : 'start'}">${esc(label)}</text>`
      nudges.current++
      nudgeOn.current = true
      snd.chalk()
      if (reduced()) {
        svg.classList.add('on')
        svg.style.opacity = '1'
        const p = svg.querySelector<SVGPathElement>('path')
        const tx = svg.querySelector<SVGTextElement>('text')
        if (p) p.style.strokeDashoffset = '0'
        if (tx) tx.style.opacity = '0.9'
        return
      }
      gsap.set(svg, { opacity: 1 })
      svg.classList.add('on')
      gsap.fromTo(svg.querySelector('path'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut' })
      gsap.fromTo(svg.querySelector('text'), { opacity: 0, x: -8 }, { opacity: 0.9, x: 0, duration: 0.6, delay: 0.5, ease: 'expo.out' })
    },
    [rectOf],
  )

  const idleReset = useCallback(() => {
    const arm = () => {
      clearTimeout(idleT.current)
      if (nudgeOn.current) nudgeOff()
      if (nudges.current >= 3) return
      idleT.current = setTimeout(() => {
        if (!live.current || openRef.current || scOn.current || tourOn.current || flying.current || hintsOn.current) {
          arm()
          return
        }
        const k = NUDGE_ORDER.find(x => !visited.current.has(x))
        if (k) nudgeTo(k)
      }, 6000)
    }
    arm()
  }, [nudgeOff, nudgeTo])

  const snapshotDesk = useCallback(
    (reason: 'nav' | 'lang', override?: { cam?: Cam; open?: PanelKey | null }) => {
      // still in the story: remember how far, so the way back leads there and not onto the desk
      const p = live.current ? undefined : Math.max(0, Math.min(1, scrollY / Math.max(1, story.current?.endY() ?? 1)))
      if (p !== undefined && reason === 'lang') return
      saveDeskSnapshot({
        live: live.current,
        p,
        cam: override?.cam ?? cam.current,
        open: override && 'open' in override ? (override.open ?? null) : openRef.current,
        printed: printed.current,
        cutOldCv: !document.getElementById('it-oldcv'),
        reason,
      })
    },
    [],
  )

  // ---------- opening things
  const go = useCallback(
    (key: OpenKey | 'overview' | 'replay') => {
      clearTimeout(leaveT.current)
      const mine = ++asked.current
      eraseHints()
      visited.current.add(isProject(key) ? 'work' : key)
      if (key === 'scissors') {
        toggleScissors()
        return
      }
      if (key === 'oldcv') {
        focusOld()
        toast(scOn.current ? labelsRef.current.sc.draw : labelsRef.current.sc.old)
        return
      }
      if (key === 'replay') {
        clearDeskSnapshot()
        setOpen(null)
        toggleScissors(false)
        if (pageHash(location.hash) === '#desk') setHash('')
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
      if (isProject(key)) {
        const slug = key
        markPolaroidDone([slug])
        const href = `/${lang}/work/${slug}`
        router.prefetch(href)
        setOpen(null)
        setNav('work')
        setPlace(labels.nav.work)
        const to = camFor(rectOf(GROUPS[key]), true)
        const workCam = camFor(rectOf(GROUPS.work), true)
        let gone = false
        const leave = () => {
          if (gone) return
          gone = true
          clearTimeout(leaveT.current)
          // Save the polaroid's screen box so the project page can FLIP from it
          const it = document.getElementById(`it-${slug}`)
          const ph = it?.querySelector<HTMLElement>('.ph')
          if (it && ph) {
            const r = ph.getBoundingClientRect()
            const w = ph.offsetWidth * cam.current.s
            const h = ph.offsetHeight * cam.current.s
            const baseR = ITEMS.find(i => i.id === slug)?.r ?? 0
            const rot = baseR + Number(gsap.getProperty(it, 'rotation'))
            try {
              sessionStorage.setItem(FROM_KEY, 'desk')
              sessionStorage.setItem(
                FLIP_KEY,
                JSON.stringify({ slug, left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - h / 2, width: w, height: h, rotation: rot, t: Date.now() }),
              )
            } catch {}
          }
          // Frame the work cluster for when the user returns via Back or ← Back to the desk
          snapshotDesk('nav', { cam: workCam, open: null })
          snd.page()
          router.push(href)
        }
        flyTo(to, leave)
        leaveT.current = setTimeout(leave, 650)
        return
      }
      if (key === 'cv' && !printed.current) {
        const r0 = rectOf(['printer'])
        r0.h += 340
        const c0 = camFor(r0, false, 1.3)
        // an open panel would cover the printer: it steps aside, the CV panel comes when the sheet is out
        setOpen(null)
        setNav('cv')
        setPlace(labels.nav.cv)
        flyTo(c0)
        void printCV().then(() => {
          // unless the visitor went elsewhere meanwhile
          if (!live.current || asked.current !== mine) return
          setOpen('cv')
          setShown('cv')
        })
        return
      }
      const navKey = (key === 'sheet' ? 'overview' : key) as NavKey
      setNav(navKey)
      setPlace(key === 'sheet' ? labels.page : labels.nav[navKey])
      const box = rectOf(GROUPS[key])
      if (key === 'cv') box.h += 340
      if (key === 'work') markPolaroidDone(GROUPS.work)
      flyTo(camFor(box, false, key === 'cv' ? 1.3 : undefined))
      setOpen(key)
      setShown(key)
    },
    [camDesk, camFor, eraseHints, flyTo, focusOld, labels.nav, labels.page, lang, printCV, rectOf, router, snapshotDesk, toast, toggleScissors],
  )

  const endTour = useCallback(
    (done = false) => {
      if (!tourOn.current) return
      tourOn.current = false
      tourTl.current?.kill()
      tourTl.current = null
      const cap = tourCap.current
      if (cap) gsap.killTweensOf(cap)
      if (!cap || reduced()) {
        setTourStep(null)
      } else {
        gsap.to(cap, { y: 30, opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: () => setTourStep(null) })
      }
      if (done) go('overview')
    },
    [go],
  )

  const startTour = useCallback(() => {
    if (tourOn.current) {
      endTour()
      return
    }
    tourOn.current = true
    asked.current++
    if (tourCap.current) gsap.killTweensOf(tourCap.current)
    eraseHints()
    setOpen(null)
    nudgeOff()
    let i = -1
    const step = () => {
      i++
      if (i >= TOUR_STOPS.length || !tourOn.current) {
        endTour(true)
        return
      }
      const k = TOUR_STOPS[i]
      visited.current.add(k)
      setNav(k)
      setPlace(labelsRef.current.nav[k])
      flyTo(camFor(rectOf(GROUPS[k]), true), undefined, 1.6)
      setTourStep({ i, text: labelsRef.current.guide.tour[i] })
      snd.touch(0.3)
      requestAnimationFrame(() => {
        if (!tourOn.current) return
        if (!reduced()) {
          if (tourText.current) gsap.fromTo(tourText.current, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.5, delay: 0.9, ease: 'expo.out' })
          if (tourBar.current) {
            const tw = gsap.fromTo(tourBar.current, { scaleX: 0 }, { scaleX: 1, duration: 7.5, ease: 'none', onComplete: step })
            tourTl.current = { kill: () => tw.kill() }
          }
        } else {
          const id = setTimeout(step, 7500)
          tourTl.current = { kill: () => clearTimeout(id) }
        }
      })
    }
    step()
    requestAnimationFrame(() => {
      if (tourCap.current && !reduced()) gsap.fromTo(tourCap.current, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out' })
    })
  }, [camFor, endTour, eraseHints, flyTo, nudgeOff, rectOf])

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
    gsap.killTweensOf([tEl, dEl])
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
        clearTimeout(hintsT.current)
        hintsT.current = setTimeout(showHints, 900)
        idleReset()
        const host = document.querySelector<HTMLElement>('#it-cloth .cloth')
        if (host) setClothHost(prev => prev ?? host)
        if (!commitTyped.current) {
          commitTyped.current = true
          fetch('/api/commit')
            .then(r => (r.ok ? r.json() : null))
            .then((c: { hash?: string; msg?: string; date?: string } | null) => {
              const meta = document.getElementById('lcm-meta')
              const el = document.getElementById('lcm')
              if (!c?.msg) {
                // GitHub is out of reach: no row is better than a wrong one
                el?.closest('li')?.setAttribute('hidden', '')
                return
              }
              if (meta) {
                const d = c.date ? new Date(c.date).toLocaleDateString(lang === 'ua' ? 'uk' : lang, { day: 'numeric', month: 'short', year: 'numeric' }) : ''
                meta.textContent = [c.hash, d].filter(Boolean).join(' · ')
              }
              if (!el) return
              if (reduced()) {
                el.textContent = c.msg
                return
              }
              const msg = c.msg
              const o = { n: 0 }
              gsap.to(o, {
                n: msg.length,
                duration: 1.4,
                delay: 0.6,
                ease: 'none',
                onStart: () => snd.type(),
                onUpdate: () => {
                  el.textContent = msg.slice(0, Math.round(o.n))
                },
              })
            })
            .catch(() => {})
        }
      } else {
        // On a slow device this desk is still running when the next page resets the scroll. That is
        // not a rewind: the snapshot just saved is what Back needs.
        if (location.pathname === `/${lang}`) clearDeskSnapshot()
        clearTimeout(leaveT.current)
        setOpen(null)
        toggleScissors(false)
        endTour(false)
        nudgeOff()
        clearTimeout(hintsT.current)
        clearTimeout(idleT.current)
        tween.current?.kill()
        tween.current = null
        flying.current = false
      }
    },
    [apply, endTour, idleReset, lang, nudgeOff, showHints, toggleScissors],
  )

  // a new language re-renders the pages: put the story's classes back
  useEffect(() => {
    story.current?.update()
  }, [lang])

  /** The loupe's little map of what lies where. */
  const refreshMini = useCallback(() => {
    setMini(
      ITEMS.filter(i => (!i.decor || i.id === 'tape') && document.getElementById(`it-${i.id}`))
        .map(i => ({ id: i.id, r: rectOf([i.id]), a: i.id === 'fc' }))
        .concat([{ id: 'sheet', r: sheetBox.current, a: true }]),
    )
  }, [rectOf])

  const lampWorld = useCallback(() => light.current, [])
  const isLive = useCallback(() => live.current, [])
  const isNight = useCallback(() => nightRef.current, [])

  // ---------- size, first frame
  useEffect(() => {
    rememberRoute()
    /** The camera to come back to after a refresh. */
    let keep: Cam | null = null
    let keepDesk = false
    /** Reads the window and lays the grown page out for it. */
    const measure = () => {
      const el = stage.current
      if (!el || !el.isConnected) return
      const w = innerWidth
      const h = el.clientHeight || innerHeight
      view.current = { w, h }
      // the grown page: one viewport plus the browser bar, scaled to SW desk pixels
      const k = SW / w
      const sh = (h + CH) * k
      sheetBox.current = { x: 1800 - SW / 2, y: 1150 - sh / 2, w: SW, h: sh }
      const s = sheetEl.current
      if (s) Object.assign(s.style, { width: `${w}px`, height: `${h + CH}px`, left: `${sheetBox.current.x}px`, top: `${sheetBox.current.y}px`, transform: `scale(${k})` })
    }
    /** The live camera after the window changed: the open panel's object, the whole desk, or as it was. */
    const reframe = (whole: boolean) => {
      const key = openRef.current
      Object.assign(cam.current, key ? camFor(rectOf(GROUPS[key])) : whole ? camDesk() : clampCam(cam.current))
    }
    const isWhole = () => Math.abs(cam.current.s - camDesk().s) < 1e-3
    let resized = false
    const size = () => {
      const first = !sized.current
      sized.current = true
      const whole = !first && (resized ? keepDesk : isWhole())
      measure()
      refreshMini()
      if (first) return
      resized = true
      keepDesk = whole
      if (live.current) {
        // a flight under way was aimed at the old window
        stop()
        reframe(whole)
      }
      apply()
      keep = plain(cam.current)
    }
    const plain = ({ x, y, s }: Cam): Cam => ({ x, y, s })
    size()
    // Ensure work-page back links know the visitor is on the atelier desk (not stale /simple)
    try {
      sessionStorage.setItem(FROM_KEY, 'desk')
    } catch {}
    const warmCloth = () => {
      const host = document.querySelector<HTMLElement>('#it-cloth .cloth')
      if (host) setClothHost(prev => prev ?? host)
    }
    // before the story, which may wake the desk at once (reduced motion, a kept place, or saved snapshot)
    throwRef.current = createThrow({
      onRest: refreshMini,
      onMove: () => {
        wakeLamp.current?.()
      },
      reduced,
    })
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
        onWarmCloth: warmCloth,
        onHold: () => {
          keep = plain(cam.current)
        },
        onResettle: () => {
          if (keep) Object.assign(cam.current, keep)
          // the pin held the stage at its old height until now: frame again with the real one
          if (resized) reframe(keepDesk)
          resized = false
          refreshMini()
          apply()
        },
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
      const snap = takeDeskSnapshot()
      const rflip = takeReverseFlip()
      const wantDesk = pageHash(location.hash) === '#desk' || !!snap || !!rflip

      let restoredOnce = false
      const restoreCam = () => {
        if (snap?.live && snap.cam && Number.isFinite(snap.cam.s) && snap.cam.s > 0.1) {
          Object.assign(cam.current, clampCam(snap.cam))
          apply()
        }
      }
      const restoreLiveDetails = () => {
        if (!snap?.live) return
        if (!restoredOnce) {
          restoredOnce = true
          if (snap.cutOldCv) {
            const old = document.getElementById('it-oldcv')
            if (old) {
              throwRef.current?.remove(old)
              old.remove()
              refreshMini()
            }
          }
          if (snap.printed) {
            printed.current = true
            const cvp = document.querySelector<HTMLElement>('#it-printer .cvp')
            if (cvp) gsap.set(cvp, { y: 0, yPercent: 0 })
          }
          if (snap.reason === 'lang' && snap.open && snap.open in PNO) {
            const pk = snap.open as PanelKey
            setOpen(pk)
            setShown(pk)
            const navKey = (pk === 'sheet' ? 'overview' : pk) as NavKey
            setNav(navKey)
            setPlace(pk === 'sheet' ? labelsRef.current.page : labelsRef.current.nav[navKey])
          }
        }
        restoreCam()
      }

      if (y != null) {
        if (story.current) story.current.jump(snap?.live ? story.current.endY() : y, () => { if (live.current) restoreLiveDetails() })
        else {
          scrollTo({ top: y, behavior: 'instant' })
          if (live.current) restoreLiveDetails()
        }
      } else if (wantDesk) {
        warmCloth()
        const endY = story.current ? story.current.endY() : (stage.current.clientHeight || innerHeight) * 11
        if (story.current && snap && !snap.live) story.current.jump(Math.round(endY * (snap.p ?? 0)))
        else if (story.current) story.current.jump(endY, restoreLiveDetails)
        else {
          scrollTo({ top: endY, behavior: 'instant' })
          restoreLiveDetails()
        }
        if (pageHash(location.hash) === '#desk') setHash('')
      }

      // Play reverse FLIP when returning from `/[lang]/work/[slug]` back to the desk (mockup 2093–2101)
      if (rflip && !reduced()) {
        requestAnimationFrame(() => {
          const it = document.getElementById(`it-${rflip.slug}`)
          const ph = it?.querySelector<HTMLElement>('.ph')
          const artHtml = ART[rflip.slug as keyof typeof ART]
          if (!it || !ph || !artHtml) return
          const r = ph.getBoundingClientRect()
          const w = ph.offsetWidth * cam.current.s
          const h = ph.offsetHeight * cam.current.s
          if (w < 24 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return
          const baseR = ITEMS.find(i => i.id === rflip.slug)?.r ?? 0
          const rot = baseR + Number(gsap.getProperty(it, 'rotation'))
          const clone = document.createElement('div')
          clone.innerHTML = artHtml
          Object.assign(clone.style, {
            position: 'fixed',
            left: '0px',
            top: '0px',
            zIndex: '120',
            pointerEvents: 'none',
            overflow: 'hidden',
            borderRadius: '3px',
            background: '#1a1714',
            transformOrigin: 'center center',
          })
          const svg = clone.querySelector('svg')
          if (svg) Object.assign(svg.style, { display: 'block', width: '100%', height: '100%' })
          document.body.appendChild(clone)
          gsap.set(ph, { opacity: 0 })
          gsap.set(clone, { x: rflip.left, y: rflip.top, width: rflip.width, height: rflip.height, rotation: 0 })
          gsap.to(clone, {
            x: r.left + r.width / 2 - w / 2,
            y: r.top + r.height / 2 - h / 2,
            width: w,
            height: h,
            rotation: rot,
            duration: 0.85,
            ease: 'expo.inOut',
            onComplete: () => {
              gsap.set(ph, { opacity: 1 })
              clone.remove()
            },
          })
        })
      }
    }
    root?.classList.add('ready')
    // Restore polaroids already viewed in this session
    for (const slug of readDonePolaroids()) {
      document.getElementById(`it-${slug}`)?.classList.add('done')
    }
    requestAnimationFrame(() => clearKeepScroll())
    const onHash = () => {
      if (pageHash(location.hash) !== '#desk') return
      const endY = story.current ? story.current.endY() : (stage.current?.clientHeight || innerHeight) * 11
      if (story.current) story.current.jump(endY)
      else scrollTo({ top: endY, behavior: 'instant' })
      setHash('')
    }
    // pins are off for a moment here, so the stage has its real height for the story to measure
    ScrollTrigger.addEventListener('revert', measure)
    addEventListener('hashchange', onHash)
    addEventListener('resize', size)
    return () => {
      ScrollTrigger.removeEventListener('revert', measure)
      removeEventListener('hashchange', onHash)
      removeEventListener('resize', size)
      clearTimeout(leaveT.current)
      clearTimeout(mvT.current)
      clearTimeout(hintsT.current)
      clearTimeout(loupeT.current)
      clearTimeout(idleT.current)
      tween.current?.kill()
      tween.current = null
      tourTl.current?.kill()
      tourTl.current = null
      story.current?.kill()
      story.current = null
      cancelRestoreScroll()
      throwRef.current?.kill()
      throwRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once; size() reads refs
  }, [])

  // Kill the story's global ScrollTrigger listeners synchronously on unmount so the next
  // route's `useLayoutEffect` (e.g. MagazineShell) never receives a stale scroll restore.
  useLayoutEffect(
    () => () => {
      story.current?.kill()
      story.current = null
      cancelRestoreScroll()
    },
    [],
  )

  // ---------- pan, pinch, wheel
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const ptrs = new Map<number, { x: number; y: number }>()
    /** `soft`: the press began on something that opens, so it is a tap until it moves. */
    let pan: { x: number; y: number; cx: number; cy: number; vx: number; vy: number; t: number; lx: number; ly: number; soft: boolean } | null = null
    let pinch: { d: number; x: number; y: number } | null = null
    const root = document.documentElement

    const startPan = (x: number, y: number, soft: boolean) => {
      pan = { x, y, cx: cam.current.x, cy: cam.current.y, vx: 0, vy: 0, t: performance.now(), lx: x, ly: y, soft }
    }
    const fingers = () => {
      const [a, b] = [...ptrs.values()]
      return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    }
    const grab = (id: number) => {
      try {
        el.setPointerCapture(id)
      } catch {}
      root.dataset.cur = 'grab'
    }

    const down = (e: PointerEvent) => {
      const t = e.target as Element
      if (e.isPrimary) {
        panned.current = false
        ptrs.clear()
        pan = pinch = null
      }
      const middle = e.pointerType === 'mouse' && e.button === 1
      if (!live.current || scOn.current || (!middle && e.button !== 0) || t.closest('.deskui, .tourcap, .panel')) return
      if (middle) {
        // Capture before Draggable sees the press, including over a photo or the fabric.
        e.preventDefault()
        e.stopPropagation()
        eraseHints()
        if (tourOn.current) endTour()
        stop()
        ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
        startPan(e.clientX, e.clientY, false)
        grab(e.pointerId)
        return
      }
      const it = t.closest('.item[data-open], .sheet')
      // loose things are picked up, fabric is stroked; from anything else the desk moves
      const hold = !!t.closest('.nopan') || (!!it && !!throwRef.current?.owns(it))
      if (hold && e.pointerType !== 'touch') return
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (ptrs.size === 1 && !hold) {
        stop()
        startPan(e.clientX, e.clientY, !!it)
        if (!it) grab(e.pointerId)
      }
      if (ptrs.size === 2) {
        // two fingers always zoom, whatever lies under them
        stop()
        throwRef.current?.release()
        pan = null
        pinch = fingers()
        panned.current = true
        for (const id of ptrs.keys()) grab(id)
      }
    }
    const move = (e: PointerEvent) => {
      if (!ptrs.has(e.pointerId)) return
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pinch && ptrs.size === 2) {
        // the point between the fingers stays between the fingers
        const f = fingers()
        const s = Math.max(small() ? 0.2 : 0.3, Math.min(2.2, (cam.current.s * f.d) / pinch.d))
        const c = zoomAround(cam.current, pinch.x, pinch.y, s)
        Object.assign(cam.current, clampCam({ s, x: c.x + f.x - pinch.x, y: c.y + f.y - pinch.y }))
        pinch = f
        apply()
        return
      }
      if (!pan) return
      if (pan.soft) {
        if (Math.hypot(e.clientX - pan.x, e.clientY - pan.y) < 7) return
        pan.soft = false
        panned.current = true
        grab(e.pointerId)
      }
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
      if (pinch && ptrs.size === 1) {
        // one finger stays down after a pinch: it goes on moving the desk
        const [q] = [...ptrs.values()]
        startPan(q.x, q.y, false)
      }
      if (ptrs.size < 2) pinch = null
      if (ptrs.size === 0) delete root.dataset.cur
      if (pan?.soft) pan = null
      if (pan && ptrs.size === 0) {
        const c = cam.current
        // Mouse drags stop exactly at release, even with a high polling rate.
        const still = e.pointerType !== 'touch' || e.type !== 'pointerup' || performance.now() - pan.t > 80
        const to = clampCam({ s: c.s, x: c.x + (still ? 0 : pan.vx * 320), y: c.y + (still ? 0 : pan.vy * 320) })
        pan = null
        if (to.x !== c.x || to.y !== c.y) ease(to, 0.9)
      }
    }
    const wheel = (e: WheelEvent) => {
      if (!live.current) return
      const target = e.target as Element
      const tape = target.closest<HTMLElement>('.tapenav')
      if (tape && !e.ctrlKey && tape.scrollWidth > tape.clientWidth) {
        e.preventDefault()
        const { x, y } = wheelPixels(e, tape.clientWidth, tape.clientWidth)
        tape.scrollLeft += Math.abs(x) > Math.abs(y) ? x : y
        return
      }
      if (target.closest('.panel, .deskui, .tourcap')) return
      // the page scrolls until the desk fills the screen, and back up from its top edge
      if (Math.abs(el.getBoundingClientRect().top) > 2) return
      const c = cam.current
      const { x, y } = wheelPixels(e, view.current.w, view.current.h)
      const up = y < 0 && Math.abs(y) > Math.abs(x)
      if (!e.ctrlKey && up && c.y >= clampCam({ ...c, y: 1e6 }).y - 1 && scrollY > 0) return
      e.preventDefault()
      if (e.ctrlKey) {
        zoomTo(e.clientX, e.clientY, cam.current.s * Math.exp(-Math.max(-30, Math.min(30, y)) * 0.01), true)
        return
      }
      stop()
      const next = clampCam({ s: c.s, x: c.x - x, y: c.y - y })
      if (next.x === c.x && next.y === c.y) return
      Object.assign(c, next)
      apply()
    }
    el.addEventListener('pointerdown', down, true)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })

    return () => {
      el.removeEventListener('pointerdown', down, true)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      delete root.dataset.cur
    }
  }, [apply, clampCam, ease, endTour, eraseHints, zoomTo])

  // ---------- keyboard: arrows pan, + and − zoom, 0 shows the whole desk, Esc closes
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.key === 'Escape') {
        if (tourOn.current) {
          e.preventDefault()
          endTour(true)
          return
        }
        if (scOn.current) {
          e.preventDefault()
          toggleScissors(false)
          return
        }
        if (openRef.current) {
          e.preventDefault()
          setOpen(null)
        }
        return
      }
      if (!live.current || t.closest('input, textarea, select, [role="menu"], .panel') || e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.key === 'Enter' || e.key === ' ') && t.matches('.item[data-open], .sheet[data-open]')) {
        e.preventDefault()
        go(t.dataset.open as OpenKey)
        return
      }
      const mv = ({ ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, number[]>)[e.key]
      const { w, h } = view.current
      if (mv) {
        e.preventDefault()
        eraseHints()
        ease(clampCam({ s: cam.current.s, x: cam.current.x + mv[0] * 180, y: cam.current.y + mv[1] * 180 }), 0.5)
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        eraseHints()
        zoomTo(w / 2, h / 2, cam.current.s * 1.3)
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault()
        eraseHints()
        zoomTo(w / 2, h / 2, cam.current.s / 1.3)
      } else if (e.key === '0' && !y2kBuf.current.endsWith('2')) {
        e.preventDefault()
        go('overview')
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [clampCam, ease, endTour, eraseHints, go, toggleScissors, zoomTo])

  // ---------- night lamp spotlight + moving shadows (PLAN phase 6.4)
  useEffect(() => {
    const el = stage.current
    if (!el) return
    lampPos.current = { x: innerWidth * 0.5, y: innerHeight * 0.42, tx: innerWidth * 0.5, ty: innerHeight * 0.42 }
    type Cache = { el: HTMLElement; r: number; ox: number; oy: number; sx: number | null; sy: number | null }
    let cache: Cache[] | null = null
    const buildCache = () => {
      cache = ITEMS.filter(i => !i.decor)
        .map((it): Cache | null => {
          const node = document.getElementById(`it-${it.id}`)
          return node ? { el: node, r: it.r || 0, ox: node.offsetLeft + node.offsetWidth / 2, oy: node.offsetTop + node.offsetHeight / 2, sx: null, sy: null } : null
        })
        .filter((x): x is Cache => !!x)
    }
    const onResize = () => {
      cache = null
      wakeLamp.current?.()
    }
    const onPtr = (e: PointerEvent) => {
      lampPos.current.tx = e.clientX
      lampPos.current.ty = e.clientY
      if (live.current && nightRef.current) wakeLamp.current?.()
    }
    el.addEventListener('pointermove', onPtr, { passive: true })
    addEventListener('resize', onResize)

    let raf = 0
    let lastTick = performance.now()
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const tick = () => {
      raf = 0
      if (!live.current || !nightRef.current) return
      const lp = lampPos.current
      const now = performance.now()
      const k2 = motion.matches ? 1 : 1 - 0.88 ** Math.min(4, (now - lastTick) / FRAME)
      lastTick = now
      const dx = lp.tx - lp.x
      const dy = lp.ty - lp.y
      const moving = Math.abs(dx) + Math.abs(dy) > 0.4
      lp.x += dx * k2
      lp.y += dy * k2
      if (lampI.current) lampI.current.style.transform = `translate3d(${lp.x.toFixed(1)}px,${lp.y.toFixed(1)}px,0)`
      if ((!moving || motion.matches) && !world.current?.classList.contains('mv')) {
        if (!cache) buildCache()
        const c = cam.current
        const lw = { x: (lp.x - c.x) / c.s, y: (lp.y - c.y) / c.s }
        light.current = lw
        const { w: vw, h: vh } = view.current
        for (const item of cache!) {
          if (!item.el.isConnected) continue
          const scx = item.ox * c.s + c.x
          const scy = item.oy * c.s + c.y
          if (scx < -400 || scy < -400 || scx > vw + 400 || scy > vh + 400) continue
          const gx = Number(gsap.getProperty(item.el, 'x'))
          const gy = Number(gsap.getProperty(item.el, 'y'))
          const ddx = item.ox + gx - lw.x
          const ddy = item.oy + gy - lw.y
          const d = Math.hypot(ddx, ddy) || 1
          const L = Math.min(36, 6 + d * 0.02)
          const th = (-(item.r + Number(gsap.getProperty(item.el, 'rotation'))) * Math.PI) / 180
          const ux = (ddx / d) * L
          const uy = (ddy / d) * L
          const sx = Math.round(ux * Math.cos(th) - uy * Math.sin(th))
          const sy = Math.round(ux * Math.sin(th) + uy * Math.cos(th))
          if (sx !== item.sx) {
            item.el.style.setProperty('--sx', `${sx}px`)
            item.sx = sx
          }
          if (sy !== item.sy) {
            item.el.style.setProperty('--sy', `${sy}px`)
            item.sy = sy
          }
        }
      }
      if (moving && !motion.matches) raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    wakeLamp.current = wake
    wake()
    return () => {
      wakeLamp.current = null
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', onPtr)
      removeEventListener('resize', onResize)
    }
  }, [])

  // ---------- scissors cutting the old CV (PLAN phase 6.3)
  useEffect(() => {
    const el = stage.current
    if (!el) return
    let cut: { x0: number; y0: number } | null = null
    const down = (e: PointerEvent) => {
      if (!scOn.current || !live.current || (e.target as Element).closest('.deskui, .tourcap')) return
      e.preventDefault()
      e.stopPropagation()
      cut = { x0: e.clientX, y0: e.clientY }
      document.body.classList.add('cutting')
      const line = cutLine.current
      if (line) {
        line.setAttribute('x1', String(e.clientX))
        line.setAttribute('y1', String(e.clientY))
        line.setAttribute('x2', String(e.clientX))
        line.setAttribute('y2', String(e.clientY))
      }
    }
    const move = (e: PointerEvent) => {
      if (!cut) return
      const line = cutLine.current
      if (line) {
        line.setAttribute('x2', String(e.clientX))
        line.setAttribute('y2', String(e.clientY))
      }
      const cur = document.querySelector<HTMLElement>('.cur')
      if (cur) gsap.set(cur, { rotation: (Math.atan2(e.clientY - cut.y0, e.clientX - cut.x0) * 180) / Math.PI })
    }
    const up = (e: PointerEvent) => {
      if (!cut) return
      const c0 = cut
      cut = null
      document.body.classList.remove('cutting')
      const cur = document.querySelector<HTMLElement>('.cur')
      if (cur) gsap.set(cur, { rotation: 0 })
      if (Math.hypot(e.clientX - c0.x0, e.clientY - c0.y0) < 12) return
      const old = document.getElementById('it-oldcv')
      if (!old) {
        toggleScissors(false)
        return
      }
      const rot = ITEMS.find(i => i.id === 'oldcv')?.r ?? 0
      const ok = cutOldCv(old, rot, cam.current, c0.x0, c0.y0, e.clientX, e.clientY, () => {
        throwRef.current?.remove(old)
      })
      if (!ok) {
        toast(labelsRef.current.sc.miss)
        return
      }
      toggleScissors(false)
      refreshMini()
      setTimeout(() => toast(labelsRef.current.sc.cut, 3200), 400)
    }
    const cancel = () => {
      if (!cut) return
      cut = null
      document.body.classList.remove('cutting')
      const cur = document.querySelector<HTMLElement>('.cur')
      if (cur) gsap.set(cur, { rotation: 0 })
    }
    el.addEventListener('pointerdown', down, true)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', cancel)
    return () => {
      el.removeEventListener('pointerdown', down, true)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', cancel)
      document.body.classList.remove('scissors', 'cutting')
    }
  }, [refreshMini, toast, toggleScissors])

  // ---------- visitor guidance: erase hints on move, reset idle timer, end tour on touch (PLAN phase 6.5)
  useEffect(() => {
    const el = stage.current
    if (!el) return
    let lastMove = 0
    const onInput = () => {
      if (live.current) idleReset()
    }
    const onPtrMove = () => {
      const n = performance.now()
      if (live.current && n - lastMove > 400) {
        lastMove = n
        idleReset()
      }
    }
    const onStageDown = (e: PointerEvent) => {
      if (!live.current) return
      eraseHints()
      if (tourOn.current && !(e.target as Element).closest('.tourtag, .tourcap')) endTour()
    }
    const onStageWheel = () => {
      if (live.current) eraseHints()
    }
    addEventListener('pointerdown', onInput, { passive: true })
    addEventListener('wheel', onInput, { passive: true })
    addEventListener('keydown', onInput, { passive: true })
    addEventListener('pointermove', onPtrMove, { passive: true })
    el.addEventListener('pointerdown', onStageDown, { passive: true })
    el.addEventListener('wheel', onStageWheel, { passive: true })
    return () => {
      clearTimeout(idleT.current)
      removeEventListener('pointerdown', onInput)
      removeEventListener('wheel', onInput)
      removeEventListener('keydown', onInput)
      removeEventListener('pointermove', onPtrMove)
      el.removeEventListener('pointerdown', onStageDown)
      el.removeEventListener('wheel', onStageWheel)
    }
  }, [endTour, eraseHints, idleReset])

  // ---------- phone tilt (mobile): the desk leans and loose things slide (mockup 1690-1706)
  useEffect(() => {
    const el = stage.current
    if (!el || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let asked = false
    const onOri = (e: DeviceOrientationEvent) => {
      if (!live.current || e.beta == null || e.gamma == null || reduced()) return
      const bt = e.beta - 35
      const gm = e.gamma
      const rx = Math.max(-7, Math.min(7, -bt * 0.16))
      const ry = Math.max(-7, Math.min(7, gm * 0.16))
      const tiltEl = rootEl.current?.querySelector<HTMLElement>('.tilt')
      if (tiltEl) gsap.to(tiltEl, { rotationX: rx, rotationY: ry, duration: 0.6, overwrite: 'auto' })
      const on = Math.abs(gm) > 14 || Math.abs(bt) > 20
      throwRef.current?.setTilt(on ? Math.sin((gm * Math.PI) / 180) * 0.7 : 0, on ? Math.sin((bt * Math.PI) / 180) * 0.7 : 0, on)
    }
    const ask = () => {
      if (asked || !live.current) return
      asked = true
      const DOE = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
      if (typeof DOE.requestPermission === 'function') {
        DOE.requestPermission()
          .then(r => {
            if (r === 'granted') addEventListener('deviceorientation', onOri)
          })
          .catch(() => {})
      } else {
        addEventListener('deviceorientation', onOri)
      }
    }
    el.addEventListener('pointerdown', ask, { passive: true })
    return () => {
      el.removeEventListener('pointerdown', ask)
      removeEventListener('deviceorientation', onOri)
      throwRef.current?.setTilt(0, 0, false)
    }
  }, [])

  // ---------- reprint CV, header Replay button, and desk snapshot before route / language navigation
  useEffect(() => {
    const onPrint = (e: Event) => {
      const who = (e as CustomEvent<string>).detail
      if (typeof who === 'string') void printCV(who)
    }
    const onReplay = () => go('replay')
    const onBeforeLeave = (e: Event) => {
      const kind = (e as CustomEvent<{ kind?: 'nav' | 'lang' }>).detail?.kind ?? 'nav'
      snapshotDesk(kind)
    }
    const onLeaveLink = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href]')
      if (!a || a.target === '_blank' || a.hasAttribute('data-go')) return
      const href = a.getAttribute('href') || ''
      if (href.startsWith('/') && !href.startsWith('//')) snapshotDesk('nav')
    }
    window.addEventListener('atelier:print', onPrint)
    window.addEventListener('atelier:replay', onReplay)
    window.addEventListener('atelier:before-leave', onBeforeLeave)
    document.addEventListener('click', onLeaveLink, true)
    return () => {
      window.removeEventListener('atelier:print', onPrint)
      window.removeEventListener('atelier:replay', onReplay)
      window.removeEventListener('atelier:before-leave', onBeforeLeave)
      document.removeEventListener('click', onLeaveLink, true)
    }
  }, [go, printCV, snapshotDesk])

  // ---------- 2022 easter egg: type "2022" or tap the brand five times (PLAN phase 6.7)
  useEffect(() => {
    let taps: number[] = []
    const toggle = () => {
      const on = document.body.classList.toggle('y2k')
      snd.glitch()
      toast(on ? labelsRef.current.y2k.on : labelsRef.current.y2k.off, 3400)
    }
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as Element | null
      if (t?.matches('input, textarea')) return
      y2kBuf.current = (y2kBuf.current + e.key).slice(-4)
      if (y2kBuf.current === '2022') {
        y2kBuf.current = ''
        toggle()
      }
    }
    const onClickDoc = (e: MouseEvent) => {
      if (!(e.target as Element | null)?.closest('header .brand')) return
      const now = performance.now()
      taps = taps.filter(x => now - x < 1600)
      taps.push(now)
      if (taps.length >= 5) {
        e.preventDefault()
        taps = []
        toggle()
      }
    }
    addEventListener('keydown', onKey)
    document.addEventListener('click', onClickDoc)
    return () => {
      removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClickDoc)
      document.body.classList.remove('y2k')
    }
  }, [toast])

  // ---------- the tape marker sits under the current section (also recalcs on resize, lang, panel, fonts)
  useEffect(() => {
    const placeMarker = () => {
      const on = tape.current?.querySelector<HTMLElement>(`[data-go="${nav}"]`)
      const m = mark.current
      if (!on || !m) return
      m.style.transform = `translateX(${on.offsetLeft}px)`
      const t = tape.current?.parentElement
      if (t && t.scrollWidth > t.clientWidth) t.scrollTo({ left: on.offsetLeft - t.clientWidth / 2 + on.offsetWidth / 2, behavior: reduced() ? 'auto' : 'smooth' })
    }
    placeMarker()
    addEventListener('resize', placeMarker)
    void document.fonts?.ready.then(placeMarker)
    return () => removeEventListener('resize', placeMarker)
  }, [nav, lang, open])

  // ---------- clicks on the desk
  const onClick = (e: React.MouseEvent) => {
    const t = e.target as Element
    if (panned.current) {
      panned.current = false
      if (!t.closest('.deskui, .tourcap')) return
    }
    // letting go of a thrown thing is not a click on that same thing
    const draggedItem = t.closest('.item')
    if (draggedItem && throwRef.current?.justDragged(draggedItem)) return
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
    <div ref={rootEl} className="desk night">
      <div className="y2kbar" aria-hidden="true">
        <span>{labels.y2k.mq}</span>
      </div>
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
        <div className="lamp" aria-hidden="true">
          <i ref={lampI} />
        </div>
        {title}
        {hud}

        <button type="button" className="deskui tourtag" onClick={startTour}>
          <i aria-hidden="true" />
          <span>{labels.guide.tag}</span>
          <small>0:30</small>
        </button>

        <div ref={tourCap} className="tourcap" hidden={!tourStep} role="status" aria-live="polite">
          <span className="tc-n">{tourStep ? `${tourStep.i + 1} / ${TOUR_STOPS.length}` : ''}</span>
          <p ref={tourText}>{tourStep?.text}</p>
          <button type="button" className="thread" onClick={() => endTour(true)}>
            {labels.guide.skip}
            <span className="arrow" aria-hidden="true">
              →
            </span>
          </button>
          <div className="tc-bar" aria-hidden="true">
            <i ref={tourBar} />
          </div>
        </div>

        <svg ref={nudgeSvg} className="nudge" aria-hidden="true" />
        <svg className="cutline" aria-hidden="true">
          <line ref={cutLine} stroke="#B86A47" strokeWidth="2.5" strokeDasharray="8 6" strokeLinecap="round" />
        </svg>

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

      <LampCord labels={labels.cord} />
      {clothHost && <Cloth host={clothHost} isLive={isLive} isNight={isNight} lampWorld={lampWorld} />}

      <Panel open={open} no={shown ? PNO[shown] : ''} title={shown ? labels.pno[shown] : ''} close={labels.close} onClose={closePanel} onGo={go}>
        {shown ? panels[shown] : null}
      </Panel>
    </div>
  )
}
