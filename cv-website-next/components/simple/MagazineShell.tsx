'use client'

import { useRef, type ReactNode } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { Draggable } from 'gsap/Draggable'
import { useGSAP } from '@gsap/react'
import Lenis from 'lenis'
import { CHAPTERS, COMMITS as commitMeta } from './chapters'
import { SLOTS } from './drawings'
import { FROM_KEY } from '@/components/work/ProjectBack'
import { FLIP_KEY } from '@/components/work/ProjectFlip'
import { fixedStep } from '@/lib/fixedStep'
import { amendEntry, pageHash, rememberRoute, setHash } from '@/lib/hash'
import { clearKeepScroll, restoreScroll, takeScroll } from '@/lib/keepScroll'

gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, useGSAP)

/** A chapter and how far into it the reader is (0 to 1). */
type Place = { i: number; f: number }
type Swing = { el: HTMLElement; a: number; v: number }

const laneColor = (l: number) =>
  ['var(--ink)', 'color-mix(in srgb,var(--ink) 55%,var(--bg))', 'color-mix(in srgb,var(--acc) 60%,var(--ink))', 'var(--acc)'][l]

/** Draws the git graph next to the commits; `progress` clips it from the top (0 to 1). */
function drawGraph(root: HTMLElement, progress: number) {
  const g = root.querySelector<SVGSVGElement>('#graph')
  const host = root.querySelector<HTMLElement>('#git')
  if (!g || !host) return
  const small = innerWidth <= 860
  const lx = (l: number) => (small ? 12 : 22) + l * (small ? 14 : 30)
  const hr = host.getBoundingClientRect()
  const ys = [...root.querySelectorAll('.commit')].map(li => li.getBoundingClientRect().top - hr.top + 38)
  const end = hr.height - 10
  let paths = `<path class="gl" d="M${lx(0)} 0 V ${end}" stroke="${laneColor(0)}" />`
  commitMeta.forEach((c, i) => {
    if (!('fork' in c)) return
    const y0 = ys[i] - 70
    const x0 = lx(0)
    const x1 = lx(c.lane)
    let d = `M${x0} ${y0} C ${x0} ${y0 + 40}, ${x1} ${y0 + 30}, ${x1} ${ys[i]}`
    if ('merge' in c) {
      const y2 = ys[i] + 90
      d += ` C ${x1} ${y2 - 20}, ${x0} ${y2 - 30}, ${x0} ${y2 + 10}`
    } else d += ` V ${end}`
    paths += `<path class="gl" d="${d}" stroke="${laneColor(c.lane)}" />`
  })
  const dots = commitMeta
    .map((c, i) => {
      const head = 'head' in c
      return `<circle class="gd" cx="${lx(c.lane)}" cy="${ys[i]}" r="${head ? 8 : 6}" fill="${head ? 'var(--bg)' : laneColor(c.lane)}" stroke="${laneColor(c.lane)}" stroke-width="${head ? 3 : 0}" />`
    })
    .join('')
  g.setAttribute('viewBox', `0 0 ${g.clientWidth} ${hr.height}`)
  g.innerHTML = `<defs><clipPath id="gclip"><rect id="gcr" x="-20" y="0" width="400" height="${progress * hr.height}"/></clipPath></defs><g fill="none" stroke-width="2" stroke-linecap="round" clip-path="url(#gclip)">${paths}</g>${dots}`
}

/** Puts the garments over the phone board, so they can fly into place. */
function layoutPieces(root: HTMLElement) {
  const stage = root.querySelector('#stage')
  const board = root.querySelector('#board')
  if (!stage || !board) return
  const st = stage.getBoundingClientRect()
  const b = board.getBoundingClientRect()
  root.querySelectorAll<HTMLElement>('.piece').forEach((el, i) => {
    const sl = SLOTS[i]
    Object.assign(el.style, {
      left: `${b.left - st.left + sl.x * b.width}px`,
      top: `${b.top - st.top + sl.y * b.height}px`,
      width: `${sl.w * b.width}px`,
      height: `${sl.h * b.height}px`,
    })
  })
}

/** The toolkit tags fall into a pile and can be thrown around (matter-js, loaded on demand). */
async function startPile(box: HTMLElement, fine: boolean, still: boolean): Promise<() => void> {
  if (still) {
    box.classList.add('static')
    return () => {}
  }
  const M = (await import('matter-js')).default
  const { Engine, Bodies, Composite, Mouse, MouseConstraint } = M
  const W = box.clientWidth
  const H = box.clientHeight
  const engine = Engine.create({ gravity: { x: 0, y: 1.1, scale: 0.001 } })
  const t = 80
  Composite.add(engine.world, [
    Bodies.rectangle(W / 2, H - 16 + t / 2, W * 2, t, { isStatic: true }),
    Bodies.rectangle(-t / 2, H / 2, t, H * 3, { isStatic: true }),
    Bodies.rectangle(W + t / 2, H / 2, t, H * 3, { isStatic: true }),
  ])
  const items = [...box.querySelectorAll<HTMLElement>('.tg')].map((el, i) => {
    const w = el.offsetWidth
    const h = el.offsetHeight
    const b = Bodies.rectangle(40 + Math.random() * (W - 80), -80 - i * 70, w, h, {
      chamfer: { radius: 8 },
      restitution: 0.25,
      friction: 0.4,
      angle: (Math.random() - 0.5) * 1.2,
    })
    Composite.add(engine.world, b)
    return { el, b, w, h }
  })
  const root = document.documentElement
  const grab = () => (root.dataset.cur = 'grab')
  const drop = () => delete root.dataset.cur
  if (fine) {
    const mouse = Mouse.create(box)
    // let the page scroll over the pile
    const mm = mouse as unknown as { mousewheel: EventListener }
    box.removeEventListener('wheel', mm.mousewheel)
    box.removeEventListener('mousewheel', mm.mousewheel)
    box.removeEventListener('DOMMouseScroll', mm.mousewheel)
    Composite.add(engine.world, MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2 } as never }))
    box.addEventListener('mousedown', grab)
    addEventListener('mouseup', drop)
  }
  let visible = true
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
  io.observe(box)
  let last = performance.now()
  let raf = 0
  const step = (now: number) => {
    raf = requestAnimationFrame(step)
    const dt = Math.min(now - last, 32)
    last = now
    if (!visible) return
    Engine.update(engine, dt)
    for (const { el, b, w, h } of items)
      el.style.transform = `translate(${b.position.x - w / 2}px,${b.position.y - h / 2}px) rotate(${b.angle}rad)`
  }
  raf = requestAnimationFrame(step)
  return () => {
    cancelAnimationFrame(raf)
    io.disconnect()
    box.removeEventListener('mousedown', grab)
    removeEventListener('mouseup', drop)
    Engine.clear(engine)
  }
}

/**
 * Wraps the magazine and runs all of its motion (ported from the approved mockup):
 * the cover turning like a page, the phone story, the rail of hangers, chapter openers,
 * the interview, the git graph, the toolkit pile and the falling "Let's talk".
 */
export default function MagazineShell({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      rememberRoute()
      try {
        sessionStorage.setItem(FROM_KEY, 'simple')
      } catch {}
      const q = gsap.utils.selector(el)
      const one = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
      const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
      const cleanups: (() => void)[] = []
      let unmounted = false
      let lenis: Lenis | null = null
      let graphP = reduce ? 1 : 0

      // hangers: a damped spring each, pushed by the pointer and the scroll speed (disabled under reduced motion)
      const swings: Swing[] = q('.hang').map(h => ({ el: h as HTMLElement, a: 0, v: 0 }))
      if (!reduce) {
        const due = fixedStep()
        const swingTick = () => {
          const steps = due(performance.now())
          if (!steps) return
          swings.forEach(s => {
            for (let i = 0; i < steps; i++) {
              s.v += -s.a * 0.03
              s.v *= 0.9
              s.a = Math.max(-0.07, Math.min(0.07, s.a + s.v))
            }
            s.el.style.transform = `rotate(${s.a}rad)`
          })
        }
        gsap.ticker.add(swingTick)
        cleanups.push(() => gsap.ticker.remove(swingTick))
        let lx = 0
        const onMove = (e: PointerEvent) => {
          const h = e.target instanceof Element ? e.target.closest('.hang') : null
          const s = h && swings.find(s => s.el === h)
          if (s) s.v += (e.clientX - lx) * 0.00025
          lx = e.clientX
        }
        addEventListener('pointermove', onMove, { passive: true })
        cleanups.push(() => removeEventListener('pointermove', onMove))
      }

      // Save hanger artwork box on primary click so `/[lang]/work/[slug]` FLIPs in smoothly (boring.html lines 636–652)
      const railEl = one('#rail')
      const onHangClick = (e: MouseEvent) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a.hang') : null
        const art = a?.querySelector<HTMLElement>('.art')
        if (!a || !art) return
        const m = a.getAttribute('href')?.match(/\/work\/([^/?#]+)/)
        if (!m) return
        const r = art.getBoundingClientRect()
        try {
          sessionStorage.setItem(FROM_KEY, 'simple')
          sessionStorage.setItem(FLIP_KEY, JSON.stringify({ slug: m[1], left: r.left, top: r.top, width: r.width, height: r.height, rotation: 0, t: Date.now() }))
        } catch {}
      }
      railEl?.addEventListener('click', onHangClick)
      cleanups.push(() => railEl?.removeEventListener('click', onHangClick))

      /** Where a chapter starts. A pinned one sits in a pin spacer: measure that, not the moving element. */
      const topOf = (n: HTMLElement) => {
        const spacer = n.parentElement?.classList.contains('pin-spacer') ? n.parentElement : n
        return Math.max(0, Math.round(spacer.getBoundingClientRect().top + scrollY))
      }
      const cut = (y: number) => {
        if (lenis) {
          lenis.resize()
          lenis.scrollTo(y, { immediate: true, force: true })
        } else scrollTo({ top: y, behavior: 'instant' })
        ScrollTrigger.update()
      }

      // The reader's place: a chapter and how far into it, because pixels mean something else
      // after a resize. It survives a turned phone, a resized window and Back from a project.
      const marks = ['cover', ...CHAPTERS].map(id => document.getElementById(id)).filter((n): n is HTMLElement => !!n)
      const tops = () => [...marks.map(topOf), document.documentElement.scrollHeight - innerHeight]
      const placeNow = (): Place => {
        const t = tops()
        let i = 0
        while (i < marks.length - 1 && t[i + 1] <= scrollY + 1) i++
        return { i, f: Math.max(0, Math.min(1, (scrollY - t[i]) / Math.max(1, t[i + 1] - t[i]))) }
      }
      let place: Place = { i: 0, f: 0 }
      let width = innerWidth
      let kept: Place | null = null
      let keptT: ReturnType<typeof setTimeout> | undefined
      let placeT: ReturnType<typeof setTimeout> | undefined
      const goKept = () => {
        if (!kept) return
        const t = tops()
        cut(Math.round(t[kept.i] + kept.f * (t[kept.i + 1] - t[kept.i])))
      }
      /** Stay at `p` while the layout settles (pins, fonts and the refresh all move things). */
      const hold = (p: Place) => {
        kept = p
        goKept()
        clearTimeout(keptT)
        keptT = setTimeout(() => {
          goKept()
          kept = null
          place = placeNow()
        }, 700)
      }
      const onPlace = () => {
        if (kept || placeT || innerWidth !== width) return
        placeT = setTimeout(() => {
          placeT = undefined
          if (!kept && innerWidth === width) place = placeNow()
        }, 120)
      }
      const onWidth = () => {
        if (innerWidth === width) return
        width = innerWidth
        hold(kept ?? place)
      }
      // leaving through a link: the place goes into this history entry, for the way back
      const onLeave = (e: MouseEvent) => {
        const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="/"]') : null
        if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
        amendEntry({ magPlace: placeNow() })
      }
      addEventListener('scroll', onPlace, { passive: true })
      addEventListener('resize', onWidth)
      ScrollTrigger.addEventListener('refresh', goKept)
      document.addEventListener('click', onLeave, true)
      cleanups.push(() => {
        clearTimeout(keptT)
        clearTimeout(placeT)
        removeEventListener('scroll', onPlace)
        removeEventListener('resize', onWidth)
        ScrollTrigger.removeEventListener('refresh', goKept)
        document.removeEventListener('click', onLeave, true)
      })
      const left = (history.state as { magPlace?: Place } | null)?.magPlace

      const redraw = () => drawGraph(el, graphP)
      drawGraph(el, graphP)
      layoutPieces(el)
      addEventListener('resize', redraw)
      cleanups.push(() => removeEventListener('resize', redraw))
      const onRefresh = () => {
        gsap.set(q('.piece'), { clearProps: 'transform' })
        layoutPieces(el)
        redraw()
      }
      ScrollTrigger.addEventListener('refreshInit', onRefresh)
      cleanups.push(() => ScrollTrigger.removeEventListener('refreshInit', onRefresh))

      // the toolkit pile starts when it comes into view (immediately static under reduced motion)
      const pile = one('#pile')
      if (pile) {
        if (reduce) {
          pile.classList.add('static')
        } else {
          ScrollTrigger.create({
            trigger: pile,
            start: 'top 75%',
            once: true,
            onEnter: () => {
              startPile(pile, fine, false).then(stop => {
                if (unmounted) stop()
                else cleanups.push(stop)
              })
            },
          })
        }
      }

      const mm = gsap.matchMedia()

      // DESKTOP: pins first, so later triggers measure the added scroll distance
      mm.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
        gsap
          .timeline({ scrollTrigger: { trigger: '#cover', start: 'top top', end: '+=110%', pin: true, scrub: 0.8 } })
          .to('#coverPage', { rotationY: -110, ease: 'power2.in', duration: 1 })
          .to('#fold', { opacity: 1, duration: 0.6 }, 0)
          .to('#coverPage', { opacity: 0, duration: 0.15 }, 0.85)
          .from('.under h2, .under li', { x: 60, opacity: 0, stagger: 0.05, duration: 0.4 }, 0.35)

        const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } })
        tl.fromTo('#ph3d', { rotateY: 180, rotateX: 8, scale: 0.9 }, { rotateY: 0, rotateX: 0, scale: 1, duration: 1.2 })
        SLOTS.forEach((sl, i) =>
          tl.fromTo(
            q('.piece')[i],
            { x: sl.from.x, y: sl.from.y, rotation: sl.from.rotate, scale: 1.7, opacity: 0 },
            { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, duration: 1, ease: 'power3.out' },
            1 + i * 0.35,
          ),
        )
        tl.to('#board', { borderColor: 'rgba(237,230,216,0)', duration: 0.3 }, '>-.2')
          .fromTo('#cap', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5 })
          .from('.float', { y: 30, opacity: 0, stagger: 0.2, duration: 0.6 }, '<')
          .to({}, { duration: 0.5 })
        ScrollTrigger.create({ trigger: '#fc', start: 'center 53%', end: '+=170%', pin: true, scrub: 0.8, animation: tl, anticipatePin: 1 })

        const st = one('#stage')
        const rx = gsap.quickTo('#phone', 'rotationX', { duration: 0.8, ease: 'power3' })
        const ry = gsap.quickTo('#phone', 'rotationY', { duration: 0.8, ease: 'power3' })
        const mv = (e: PointerEvent) => {
          if (!st) return
          const r = st.getBoundingClientRect()
          ry(((e.clientX - r.left) / r.width - 0.5) * 22)
          rx(-((e.clientY - r.top) / r.height - 0.5) * 14)
        }
        const lv = () => {
          rx(0)
          ry(0)
        }
        st?.addEventListener('pointermove', mv)
        st?.addEventListener('pointerleave', lv)

        const rail = one('#rail')
        const dist = () => (rail ? rail.scrollWidth - innerWidth : 0)
        gsap.to(rail, {
          x: () => -dist(),
          ease: 'none',
          scrollTrigger: {
            trigger: '#railPin',
            start: 'top top',
            end: () => `+=${dist() + innerHeight * 0.4}`,
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: self => {
              const v = self.getVelocity()
              swings.forEach((s, i) => (s.v += Math.max(-0.004, Math.min(0.004, v * -0.0000012 * (1 + i * 0.1)))))
            },
          },
        })
        return () => {
          st?.removeEventListener('pointermove', mv)
          st?.removeEventListener('pointerleave', lv)
        }
      })

      // PHONE: the phone story plays once, the rail scrolls sideways by touch
      mm.add('(max-width: 860px) and (prefers-reduced-motion: no-preference)', () => {
        const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } })
        tl.fromTo('#ph3d', { rotateY: 180 }, { rotateY: 0, duration: 1 })
        SLOTS.forEach((sl, i) =>
          tl.fromTo(
            q('.piece')[i],
            { x: sl.from.x * 0.5, y: sl.from.y * 0.5, rotation: sl.from.rotate, opacity: 0 },
            { x: 0, y: 0, rotation: 0, opacity: 1, duration: 0.8, ease: 'power3.out' },
            0.8 + i * 0.2,
          ),
        )
        tl.fromTo('#cap', { opacity: 0 }, { opacity: 1, duration: 0.4 })
        ScrollTrigger.create({ trigger: '#stage', start: 'top 70%', once: true, animation: tl, refreshPriority: -1 })
        const rail = one('#rail')
        let px = 0
        const onScroll = () => {
          if (!rail) return
          const d = rail.scrollLeft - px
          px = rail.scrollLeft
          swings.forEach(s => (s.v += Math.max(-0.004, Math.min(0.004, d * -0.0001))))
        }
        rail?.addEventListener('scroll', onScroll, { passive: true })
        return () => rail?.removeEventListener('scroll', onScroll)
      })

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // smooth scrolling with a fine pointer; anchors glide to their chapter
        if (fine) {
          lenis = new Lenis({ lerp: 0.085 })
          /**
           * A calm jump to a chapter: a long trip first cuts to about a screen before the
           * target, then glides the rest, so the reader never races through every pinned
           * scene on the way (feedback of 5 Dec: the jump was far too fast).
           */
          const glideTo = (target: HTMLElement) => {
            if (!lenis) return
            const y = topOf(target)
            const d = y - scrollY
            const near = innerHeight * 1.1
            const glide = () => lenis?.scrollTo(y, { duration: 1.4, easing: t => 1 - Math.pow(1 - t, 4), force: true })
            if (Math.abs(d) <= near * 2) return glide()
            // a short fade hides the cut
            gsap.to(el, {
              opacity: 0,
              duration: 0.2,
              ease: 'power1.in',
              onComplete: () => {
                lenis?.scrollTo(y - Math.sign(d) * near, { immediate: true, force: true })
                ScrollTrigger.update()
                glide()
                gsap.to(el, { opacity: 1, duration: 0.45, ease: 'power1.out' })
              },
            })
          }
          lenis.on('scroll', ScrollTrigger.update)
          const raf = (t: number) => lenis?.raf(t * 1000)
          gsap.ticker.add(raf)
          gsap.ticker.lagSmoothing(0)
          const onClick = (e: MouseEvent) => {
            const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null
            const target = a && document.querySelector<HTMLElement>(a.getAttribute('href') || '')
            if (!target) return
            e.preventDefault()
            glideTo(target)
            setHash(a.getAttribute('href') ?? '')
          }
          const onToc = (e: Event) => ((e as CustomEvent<boolean>).detail ? lenis?.stop() : lenis?.start())
          document.addEventListener('click', onClick)
          addEventListener('mag:toc', onToc)
          cleanups.push(() => {
            gsap.ticker.remove(raf)
            gsap.ticker.lagSmoothing(500, 33)
            document.removeEventListener('click', onClick)
            removeEventListener('mag:toc', onToc)
            lenis?.destroy()
            lenis = null
          })
        }

        // cover intro: masthead letters drop, cover lines fly in from the sides
        gsap
          .timeline({ delay: 0.1 })
          .from('#coverPage img', { scale: 1.25, duration: 2.2, ease: 'expo.out' })
          .from('#mast span', { yPercent: -130, rotation: () => gsap.utils.random(-25, 25), opacity: 0, stagger: { each: 0.07, from: 'random' }, duration: 1.3, ease: 'bounce.out' }, 0.2)
          .from('[data-cl="l"]', { x: -120, opacity: 0, duration: 1.1, ease: 'power3.out' }, 0.9)
          .from('[data-cl="r"]', { x: 120, opacity: 0, duration: 1.1, ease: 'power3.out' }, 1)
          .from('[data-cl="b"], .issue', { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out' }, 1.2)

        // chapter openers: the number rises, the page above slides over them
        q('[data-opener]').forEach(op => {
          gsap.from(op.querySelector('.num'), { yPercent: 40, opacity: 0, scale: 0.8, ease: 'none', scrollTrigger: { trigger: op, start: 'top bottom', end: 'top 20%', scrub: true } })
          gsap.from(op.querySelectorAll('h2, p'), { y: 60, opacity: 0, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: op, start: 'top 80%', end: 'top 10%', scrub: true } })
          gsap.to(op.firstElementChild, { scale: 0.86, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: op, start: 'bottom bottom', end: 'bottom top', scrub: true } })
          ScrollTrigger.create({ trigger: op, start: 'bottom bottom', end: 'bottom top', pin: true, pinSpacing: false })
        })

        // Wait for web fonts before SplitText measures line & word wrapping
        const splitCleanups: (() => void)[] = []
        const initSplits = () => {
          if (unmounted) return
          q('[data-split]').forEach(h => {
            const s = SplitText.create(h, { type: 'lines', linesClass: 'split-line', mask: 'lines' })
            const tw = gsap.from(s.lines, { yPercent: 105, duration: 1.2, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } })
            splitCleanups.push(() => {
              tw.scrollTrigger?.kill()
              tw.kill()
              s.revert()
            })
          })
          q('[data-words]').forEach(b => {
            const s = SplitText.create(b, { type: 'words' })
            const tw = gsap.fromTo(s.words, { opacity: 0.12 }, { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: b, start: 'top 85%', end: 'bottom 55%', scrub: true } })
            splitCleanups.push(() => {
              tw.scrollTrigger?.kill()
              tw.kill()
              s.revert()
            })
          })
          ScrollTrigger.refresh()
        }
        if (document.fonts) void document.fonts.ready.then(initSplits)
        else initSplits()
        // fly in from alternating sides
        q('main [data-in]').forEach((n, i) =>
          gsap.from(n, { x: i % 2 ? 60 : -60, y: 30, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: n, start: 'top 90%' } }),
        )
        // interview: the polaroid flies in, a grease pencil circles a frame
        gsap.from('#polaroid', { x: -260, y: 80, rotation: -28, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '#polaroid', start: 'top 85%' } })
        gsap.from('#sheet', { x: 200, rotation: 10, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '#sheet', start: 'top 92%' } })
        const gp = one<SVGPathElement>('#grease')
        if (gp) {
          const gl = gp.getTotalLength()
          gsap.fromTo(gp, { strokeDasharray: gl, strokeDashoffset: gl }, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', delay: 0.5, scrollTrigger: { trigger: '#sheet', start: 'top 85%' } })
        }

        // archive: the graph draws top to bottom, commits are typed
        graphP = 0
        redraw()
        ScrollTrigger.create({
          trigger: '#git',
          start: 'top 75%',
          end: 'bottom 55%',
          scrub: true,
          onUpdate: self => {
            graphP = self.progress
            const r = el.querySelector('#gcr')
            const host = one('#git')
            if (r && host) r.setAttribute('height', String(self.progress * host.getBoundingClientRect().height))
          },
        })
        q('.commit').forEach((c, i) => {
          const cmd = c.querySelector<HTMLElement>('.cmd')
          const txt = cmd?.dataset.cmd ?? ''
          const rest = [...c.querySelectorAll('.body > :not(.cmd)')]
          gsap.set(rest, { opacity: 0, y: 16 })
          ScrollTrigger.create({
            trigger: c,
            start: 'top 78%',
            once: true,
            onEnter: () => {
              const o = { n: 0 }
              const dot = el.querySelectorAll('.gd')[i]
              if (dot) gsap.from(dot, { attr: { r: 0 }, duration: 0.6, ease: 'back.out(3)' })
              gsap
                .timeline()
                .to(o, { n: txt.length, duration: txt.length * 0.022, ease: 'none', onUpdate: () => cmd && (cmd.textContent = txt.slice(0, Math.round(o.n))) })
                .add(() => cmd?.classList.add('done'))
                .to(rest, { opacity: 1, y: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out' })
            },
          })
        })

        // back cover: the letters fall in and can be pulled around
        gsap.from('#talk .l', {
          y: () => -innerHeight * gsap.utils.random(0.45, 0.7),
          rotation: () => gsap.utils.random(-40, 40),
          duration: 1.6,
          ease: 'bounce.out',
          stagger: { each: 0.07, from: 'random' },
          scrollTrigger: { trigger: '#talk', start: 'top 85%' },
        })
        const drags = Draggable.create(q('#talk .l'), {
          type: 'x,y',
          zIndexBoost: true,
          onPress() {
            document.documentElement.dataset.cur = 'grab'
          },
          onDrag() {
            gsap.set(this.target, { rotation: this.x * 0.08 })
          },
          onRelease() {
            delete document.documentElement.dataset.cur
            gsap.to(this.target, { x: 0, y: 0, rotation: 0, duration: 1.6, ease: 'elastic.out(1,.3)' })
          },
        })
        return () => {
          drags.forEach(d => d.kill())
          splitCleanups.forEach(fn => fn())
        }
      })

      // header colour: created AFTER pinned sections so trigger positions account for pin spacers (boring.html lines 884–885)
      // The dark cover needs light type from the very first pixel until it has gone: on a desktop it
      // turns like a page (most of the way through its pin), elsewhere it scrolls out under the header.
      const coverEl = one('#cover')
      const turns = matchMedia('(min-width: 861px) and (prefers-reduced-motion: no-preference)')
      const onCover = () => {
        if (!coverEl) return
        const end = turns.matches ? innerHeight * 1.1 * 0.8 : coverEl.offsetHeight - 48
        el.classList.toggle('hdr-light', scrollY < end)
      }
      onCover()
      addEventListener('scroll', onCover, { passive: true })
      ScrollTrigger.addEventListener('refresh', onCover)
      cleanups.push(() => {
        removeEventListener('scroll', onCover)
        ScrollTrigger.removeEventListener('refresh', onCover)
        el.classList.remove('hdr-light')
      })
      ScrollTrigger.create({ trigger: '#back', start: 'top 70px', end: 'bottom top', toggleClass: { targets: el, className: 'hdr-dark' } })

      // with reduced motion the commits are shown whole (no blinking caret) and the graph is drawn at once
      if (reduce) {
        q('.cmd').forEach(c => {
          c.textContent = c.dataset.cmd ?? ''
          c.classList.add('done')
        })
      }

      const jumpToHash = () => {
        const hash = pageHash(location.hash)
        const target = hash && document.getElementById(hash.slice(1))
        if (!target) return
        if (hash !== location.hash) setHash(hash)
        cut(topOf(target))
      }

      const onLoad = () => {
        redraw()
        layoutPieces(el)
        ScrollTrigger.refresh()
        // a language switch keeps the reader's place; otherwise honor direct #ch2..#back hashes after pins settle
        const y = takeScroll()
        if (y != null) {
          if (lenis) cut(y)
          else restoreScroll(y)
        } else if (left) {
          hold(left)
        } else if (location.hash) {
          jumpToHash()
          requestAnimationFrame(jumpToHash)
        }
        clearKeepScroll()
      }
      if (document.readyState === 'complete') requestAnimationFrame(onLoad)
      else addEventListener('load', onLoad, { once: true })
      document.fonts?.ready.then(() => ScrollTrigger.refresh())

      return () => {
        unmounted = true
        cleanups.forEach(f => f())
        mm.revert()
      }
    },
    { scope: root },
  )

  return (
    <div ref={root} className="mag">
      {children}
    </div>
  )
}
