'use client'

import gsap from 'gsap'
import { useEffect } from 'react'
import * as THREE from 'three'
import { skills } from '@/content/cv'
import { fixedStep } from '@/lib/fixedStep'
import { ripple } from '@/lib/ripple'
import { snd } from '@/lib/sound'

type Props = {
  /** The `.cloth` container inside `#it-cloth`. */
  host: HTMLElement
  isLive: () => boolean
  isNight: () => boolean
  lampWorld: () => { x: number; y: number }
}

const Wc = 800
const Hc = 540
const N = 18
const SZ = 128

const PATS: ((g: CanvasRenderingContext2D, s: number) => void)[] = [
  (g, s) => {
    g.fillStyle = '#B86A47'
    g.fillRect(0, 0, s, s)
    g.strokeStyle = 'rgba(0,0,0,.16)'
    g.lineWidth = 5
    for (let i = -s; i < s * 2; i += 12) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i + s, s)
      g.stroke()
    }
    g.strokeStyle = 'rgba(255,255,255,.08)'
    for (let i = -s; i < s * 2; i += 12) {
      g.beginPath()
      g.moveTo(i, s)
      g.lineTo(i + s, 0)
      g.stroke()
    }
  },
  (g, s) => {
    g.fillStyle = '#2b2a2e'
    g.fillRect(0, 0, s, s)
    g.fillStyle = 'rgba(237,230,216,.25)'
    for (let x = 6; x < s; x += 16)
      for (let y = 6; y < s; y += 16) {
        g.beginPath()
        g.arc(x, y, 2.2, 0, 7)
        g.fill()
      }
  },
  (g, s) => {
    g.fillStyle = '#a98463'
    g.fillRect(0, 0, s, s)
    g.fillStyle = 'rgba(0,0,0,.18)'
    for (let x = 0; x < s; x += 12) g.fillRect(x, 0, 5, s)
  },
  (g, s) => {
    g.fillStyle = '#d8cbb3'
    g.fillRect(0, 0, s, s)
    g.fillStyle = 'rgba(0,0,0,.07)'
    for (let x = 0; x < s; x += 5) {
      g.fillRect(x, 0, 1.5, s)
      g.fillRect(0, x, s, 1.5)
    }
  },
  (g, s) => {
    g.fillStyle = '#6f6a5f'
    g.fillRect(0, 0, s, s)
    g.strokeStyle = 'rgba(255,255,255,.13)'
    g.lineWidth = 3
    for (let i = -s; i < s * 2; i += 18) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i + s, s)
      g.stroke()
    }
  },
  (g, s) => {
    g.fillStyle = '#34333a'
    g.fillRect(0, 0, s, s)
    g.fillStyle = 'rgba(184,106,71,.5)'
    for (let x = 0; x < s; x += 40)
      for (let y = 0; y < s; y += 40) {
        g.fillRect(x, y, 20, 20)
        g.fillRect(x + 20, y + 20, 20, 20)
      }
  },
]

function makeTex(name: string, lvl: number, core: boolean, i: number) {
  const s = 256
  const c = document.createElement('canvas')
  c.width = c.height = s
  const g = c.getContext('2d')!
  g.beginPath()
  const t = 14
  for (let x = 0; x <= s; x += t) g.lineTo(x, (x / t) % 2 ? 8 : 0)
  for (let y = t; y <= s; y += t) g.lineTo(s - ((y / t) % 2 ? 8 : 0), y)
  for (let x = s - t; x >= 0; x -= t) g.lineTo(x, s - ((x / t) % 2 ? 8 : 0))
  for (let y = s - t; y > 0; y -= t) g.lineTo((y / t) % 2 ? 8 : 0, y)
  g.closePath()
  g.save()
  g.clip()
  ;(core ? PATS[0] : PATS[1 + (i % 5)])(g, s)
  g.fillStyle = '#f2ece1'
  g.shadowColor = 'rgba(0,0,0,.3)'
  g.shadowBlur = 6
  g.shadowOffsetY = 2
  g.beginPath()
  if (g.roundRect) g.roundRect(20, s - 84, s - 40, 62, 6)
  else g.rect(20, s - 84, s - 40, 62)
  g.fill()
  g.shadowColor = 'transparent'
  g.fillStyle = '#0E0E10'
  g.font = '800 24px "Manrope Variable", sans-serif'
  g.fillText(name, 32, s - 50)
  g.fillStyle = '#8a6a4f'
  g.font = '700 17px "Manrope Variable", sans-serif'
  g.fillText('●'.repeat(lvl) + '○'.repeat(5 - lvl), 32, s - 28)
  g.restore()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

type Swatch = {
  m: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>
  sh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>
  geo: THREE.PlaneGeometry
  base: Float32Array
  h: Float32Array
  v: Float32Array
  baseZ: number
  /** Where the swatch belongs: tosses land around it, so the samples stay readable. */
  home: { x: number; y: number; r: number }
  toss: gsap.core.Timeline | null
  lastZ: number
  tossing: boolean
  energy: number
}

/**
 * Real fabric swatches in Three.js (SPEC 4, PLAN phase 6.8): each skill is a cloth mesh
 * with a damped wave simulation lit by the desk lamp, rendered on demand. Loaded lazily
 * when the desk wakes; the server-rendered DOM swatches stay as fallback.
 */
export default function Cloth({ host, isLive, isNight, lampWorld }: Props) {
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const item = host.closest<HTMLElement>('#it-cloth')
    const cv = document.createElement('canvas')
    cv.width = Wc
    cv.height = Hc
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true })
    } catch {
      return
    }

    host.classList.add('webgl', 'nopan')
    host.appendChild(cv)

    renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1))
    renderer.setSize(Wc, Hc, false)
    renderer.outputColorSpace = THREE.SRGBColorSpace

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(30, Wc / Hc, 10, 5000)
    camera.position.set(0, 0, Hc / 2 / Math.tan((15 * Math.PI) / 180))
    camera.lookAt(0, 0, 0)

    const hemi = new THREE.HemisphereLight(0xfff4e6, 0x2a2520, 1.2)
    scene.add(hemi)
    const sun = new THREE.DirectionalLight(0xffffff, 1.7)
    sun.position.set(-300, 420, 520)
    scene.add(sun)
    const lampL = new THREE.PointLight(0xffc48a, 0, 0, 0)
    scene.add(lampL)

    const shCanvas = document.createElement('canvas')
    shCanvas.width = shCanvas.height = 128
    const sg = shCanvas.getContext('2d')!
    const gr = sg.createRadialGradient(64, 64, 10, 64, 64, 64)
    gr.addColorStop(0, 'rgba(0,0,0,.65)')
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    sg.fillStyle = gr
    sg.fillRect(0, 0, 128, 128)
    const shTex = new THREE.CanvasTexture(shCanvas)

    const sw: Swatch[] = []
    const shGeo = new THREE.PlaneGeometry(SZ * 1.35, SZ * 1.35)
    const COLS = skills.length > 15 ? 6 : 5
    const stepX = (Wc - 172) / (COLS - 1)

    /** What was put down last lies on top, with its shadow on whatever is under it. */
    let top = 0
    const stack = (m: THREE.Object3D, sh: THREE.Object3D) => {
      sh.renderOrder = ++top
      m.renderOrder = ++top
    }

    let dead = false
    let io: IntersectionObserver | null = null

    const onMove = (e: PointerEvent) => {
      if (!isLive() || reduced) return
      const t = hit(e)
      const now = performance.now()
      if (t) {
        const sp = last ? Math.min(40, Math.hypot(e.clientX - last.x, e.clientY - last.y)) : 4
        poke(t.s, t.uv, sp * 0.35)
        if (sp > 3) snd.fabric(Math.min(1, sp / 30), e.clientX)
      }
      if (hover !== (t?.s ?? null)) {
        if (hover && !hover.tossing) gsap.to(hover.m.position, { z: hover.baseZ, duration: 0.4 })
        hover = t?.s ?? null
        if (hover && !hover.tossing) gsap.to(hover.m.position, { z: hover.baseZ + 8, duration: 0.4 })
      }
      cv.style.cursor = t ? 'grab' : 'default'
      last = { x: e.clientX, y: e.clientY, t: now }
    }

    const onLeave = () => {
      last = null
      if (hover && !hover.tossing) gsap.to(hover.m.position, { z: hover.baseZ, duration: 0.4 })
      hover = null
    }

    const onDown = (e: PointerEvent) => {
      downAt = { x: e.clientX, y: e.clientY }
    }

    const onUp = (e: PointerEvent) => {
      if (!downAt || !isLive()) return
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y)
      downAt = null
      if (moved > 8 || reduced) return
      const t = hit(e)
      if (!t) return
      const s = t.s
      const m = s.m
      // a second click catches the swatch in the air and throws it again from there
      s.toss?.kill()
      gsap.killTweensOf(m.position)
      s.tossing = true
      stack(m, s.sh)
      snd.whoosh()
      const nx = Math.max(-Wc / 2 + 70, Math.min(Wc / 2 - 70, s.home.x + (Math.random() - 0.5) * 28))
      const ny = Math.max(-Hc / 2 + 70, Math.min(Hc / 2 - 70, s.home.y + (Math.random() - 0.5) * 24))
      s.toss = gsap
        .timeline({ onUpdate: () => { s.energy = 1 } })
        .to(m.position, { z: 190, duration: 0.42, ease: 'power2.out' })
        .to(m.rotation, { x: (Math.random() - 0.5) * 1.6, y: (Math.random() - 0.5) * 1.6, z: s.home.r + (Math.random() - 0.5) * 0.9, duration: 0.42, ease: 'power2.out' }, 0)
        .to(m.position, { x: nx, y: ny, duration: 0.9, ease: 'power1.inOut' }, 0)
        .to(m.position, { z: s.baseZ, duration: 0.48, ease: 'power2.in' }, 0.42)
        .to(m.rotation, { x: 0, y: 0, duration: 0.48, ease: 'power2.in' }, 0.42)
        .add(() => {
          s.tossing = false
          s.toss = null
          snd.land()
          // it lands on one corner first and the wave runs across the cloth
          const cx = Math.random() * (N - 1)
          const cy = Math.random() * (N - 1)
          for (let y = 0; y < N; y++)
            for (let x = 0; x < N; x++) s.v[y * N + x] += 5 * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / 14)
          s.energy = 1
        }, 0.9)
    }

    // a click on a swatch tosses it instead of opening the skills panel
    const onClick = (e: MouseEvent) => {
      if (reduced) return
      if (hit(e)) e.stopPropagation()
    }

    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    let last: { x: number; y: number; t: number } | null = null
    let downAt: { x: number; y: number } | null = null
    let hover: Swatch | null = null

    const hit = (e: { clientX: number; clientY: number }) => {
      const r = cv.getBoundingClientRect()
      if (!r.width || !r.height) return null
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      // the one you see on top, not the one nearest by depth
      const o = ray.intersectObjects(sw.map(s => s.m)).sort((a, b) => b.object.renderOrder - a.object.renderOrder)[0]
      if (!o || !o.uv) return null
      const s = sw.find(x => x.m === o.object)
      return s ? { s, uv: o.uv } : null
    }

    const poke = (s: Swatch, uv: THREE.Vector2, amt: number, rad = 2) => {
      const gx = Math.round(uv.x * (N - 1))
      const gy = Math.round((1 - uv.y) * (N - 1))
      for (let y = -rad; y <= rad; y++)
        for (let x = -rad; x <= rad; x++) {
          const X = gx + x
          const Y = gy + y
          if (X < 0 || Y < 0 || X >= N || Y >= N) continue
          const f = 1 - Math.hypot(x, y) / (rad + 1)
          if (f > 0) s.v[Y * N + X] -= amt * f
        }
      s.energy = 1
    }

    const ready = document.fonts ? document.fonts.ready.catch(() => {}) : Promise.resolve()
    void ready.then(async () => {
      if (dead) return
      skills.forEach((sk, i) => {
        const size = SZ * (skills.length > 15 ? 0.9 : 1)
        const geo = new THREE.PlaneGeometry(size, size, N - 1, N - 1)
        const mat = new THREE.MeshStandardMaterial({
          map: makeTex(sk.name, sk.level, !!sk.core, i),
          roughness: 0.92,
          metalness: 0,
          side: THREE.DoubleSide,
          transparent: true,
          alphaTest: 0.5,
          // Swatches lie on top of each other like paper. By depth their waves would cut through.
          depthTest: false,
          depthWrite: false,
        })
        const m = new THREE.Mesh(geo, mat)
        const c = i % COLS
        const r = Math.floor(i / COLS)
        const bx = -Wc / 2 + 86 + c * stepX + ((i * 37) % 23) - 11 + (r % 2) * 10
        const by = Hc / 2 - 92 - r * 172 + ((i * 53) % 21) - 10
        const baseZ = 2 + i * 0.2
        m.position.set(bx, by, baseZ)
        m.rotation.z = ((((i * 47) % 24) - 12) * Math.PI) / 180
        const sh = new THREE.Mesh(shGeo, new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthTest: false, depthWrite: false, opacity: 0.5 }))
        sh.position.set(bx, by - 8, 0.5)
        stack(m, sh)
        scene.add(sh)
        scene.add(m)
        const P = geo.attributes.position
        const base = new Float32Array(N * N)
        const h = new Float32Array(N * N)
        const v = new Float32Array(N * N)
        const p1 = Math.random() * 6
        const p2 = Math.random() * 6
        const p3 = Math.random() * 6
        for (let k = 0; k < N * N; k++) {
          const x = P.getX(k)
          const y = P.getY(k)
          base[k] = 2.4 * Math.sin(x * 0.07 + p1) * Math.cos(y * 0.05 + p2) + 1.3 * Math.sin((x + y) * 0.11 + p3)
          P.setZ(k, base[k])
        }
        P.needsUpdate = true
        geo.computeVertexNormals()
        sw.push({ m, sh, geo, base, h, v, baseZ, home: { x: bx, y: by, r: m.rotation.z }, toss: null, lastZ: baseZ, tossing: false, energy: 1 })
      })

      try {
        if (renderer.extensions.has('KHR_parallel_shader_compile')) await renderer.compileAsync(scene, camera)
        else renderer.compile(scene, camera)
      } catch {}
      if (dead) return

      cv.addEventListener('pointermove', onMove)
      cv.addEventListener('pointerleave', onLeave)
      cv.addEventListener('pointerdown', onDown)
      cv.addEventListener('pointerup', onUp)
      cv.addEventListener('click', onClick)

      let visible = true
      let force = 3
      let lastL = ''
      const due = fixedStep()
      io = new IntersectionObserver(([en]) => {
        visible = en.isIntersecting
        if (visible) force = 2
      })
      io.observe(cv)

      const ix = item?.offsetLeft ?? 2110
      const iy = item?.offsetTop ?? 1390
      renderer.setAnimationLoop(() => {
        const steps = due(performance.now())
        if (!visible || (!isLive() && !force) || !steps) return
        const night = isNight()
        const lw = lampWorld()
        const lk = night ? `${Math.round(lw.x / 24)},${Math.round(lw.y / 24)}` : 'day'
        if (lk !== lastL) {
          lastL = lk
          force = Math.max(force, 1)
          lampL.position.set(lw.x - ix - Wc / 2, Hc / 2 - (lw.y - iy), 300)
          lampL.intensity = night ? 3.4 : 0
          sun.intensity = night ? 0.25 : 1.7
          hemi.intensity = night ? 0.35 : 1.2
        }
        let any = force > 0
        for (const s of sw) {
          // Toss updates already set energy. Hover only moves the swatch on the z axis.
          if (s.energy < 0.004 && s.m.position.z === s.lastZ) continue
          any = true
          const { h, v, base, geo } = s
          const P = geo.attributes.position
          if (steps) {
            // air drag: the edges trail behind while the swatch flies up and billow as it falls
            const dz = (s.m.position.z - s.lastZ) / steps
            s.lastZ = s.m.position.z
            const drag = s.tossing ? Math.max(-14, Math.min(14, dz)) * 0.09 : 0
            let e = 0
            for (let i = 0; i < steps; i++) {
              if (drag)
                for (let y = 0; y < N; y++)
                  for (let x = 0; x < N; x++) v[y * N + x] -= drag * (((x / (N - 1)) * 2 - 1) ** 2 + ((y / (N - 1)) * 2 - 1) ** 2)
              e = ripple(h, v, N)
            }
            s.energy = s.energy >= 1 ? 0.5 : e
          }
          for (let k = 0; k < N * N; k++) P.setZ(k, base[k] + h[k])
          P.needsUpdate = true
          geo.computeVertexNormals()
          const z = s.m.position.z
          s.sh.position.set(s.m.position.x + z * 0.12, s.m.position.y - 8 - z * 0.2, 0.5)
          s.sh.material.opacity = Math.max(0.12, 0.5 - z / 500)
          s.sh.scale.setScalar(1 + z / 400)
        }
        if (!any) return
        force = Math.max(0, force - 1)
        renderer.render(scene, camera)
      })
    })

    return () => {
      dead = true
      io?.disconnect()
      renderer.setAnimationLoop(null)
      cv.removeEventListener('pointermove', onMove)
      cv.removeEventListener('pointerleave', onLeave)
      cv.removeEventListener('pointerdown', onDown)
      cv.removeEventListener('pointerup', onUp)
      cv.removeEventListener('click', onClick)
      for (const s of sw) {
        s.toss?.kill()
        gsap.killTweensOf(s.m.position)
        gsap.killTweensOf(s.m.rotation)
        s.geo.dispose()
        s.m.material.map?.dispose()
        s.m.material.dispose()
        s.sh.material.dispose()
      }
      shGeo.dispose()
      shTex.dispose()
      renderer.dispose()
      cv.remove()
      host.classList.remove('webgl', 'nopan')
    }
  }, [host, isLive, isNight, lampWorld])

  return null
}
