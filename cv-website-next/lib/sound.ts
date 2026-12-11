/**
 * Short real recordings (CC0 foley, SPEC 6), off by default, loaded lazily the first time
 * sound is switched on. Played through Web Audio with a compressor and ±5 % random pitch.
 */

const NAMES = [
  'fabric',
  'fabric2',
  'paper',
  'paper2',
  'page',
  'snip',
  'knock',
  'card',
  'swish',
  'cord',
  'on',
  'ratchet',
  'chalk',
  'erase',
  'type',
  'glitch',
  'tape',
] as const

type Name = (typeof NAMES)[number]

let ctx: AudioContext | null = null
let out: DynamicsCompressorNode | null = null
let on = false
const buf: Partial<Record<Name, AudioBuffer>> = {}
const last: Partial<Record<Name, number>> = {}
const listeners = new Set<(v: boolean) => void>()

function load(n: Name) {
  if (!ctx) return
  const ac = ctx
  fetch(`/snd/${n}.mp3`)
    .then(r => (r.ok ? r.arrayBuffer() : Promise.reject()))
    .then(a => ac.decodeAudioData(a))
    .then(b => {
      buf[n] = b
    })
    .catch(() => {})
}

function init() {
  if (typeof window === 'undefined' || ctx) return
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!AC) return
  ctx = new AC()
  out = ctx.createDynamicsCompressor()
  out.threshold.value = -14
  out.ratio.value = 3
  const g = ctx.createGain()
  g.gain.value = 0.9
  out.connect(g).connect(ctx.destination)
  NAMES.forEach(load)
}

function play(n: Name, vol = 0.6, rate = 1, gap = 0, when = 0, pan = 0) {
  if (!on || !ctx || !out || !buf[n]) return
  const now = performance.now()
  if (gap && now - (last[n] ?? 0) < gap) return
  last[n] = now
  const s = ctx.createBufferSource()
  const g = ctx.createGain()
  s.buffer = buf[n]!
  s.playbackRate.value = rate * (1 + (Math.random() - 0.5) * 0.1)
  g.gain.value = vol
  let node: AudioNode = s.connect(g)
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, pan))
    node = node.connect(p)
  }
  node.connect(out)
  s.start(ctx.currentTime + when)
}

const panX = (x?: number) => (x == null || typeof window === 'undefined' ? 0 : (x / innerWidth - 0.5) * 1.2)

export const snd = {
  get on() {
    return on
  },
  subscribe(fn: (v: boolean) => void) {
    listeners.add(fn)
    return () => {
      listeners.delete(fn)
    }
  },
  toggle() {
    if (!ctx) init()
    on = !on
    ctx?.resume?.()
    listeners.forEach(fn => fn(on))
    if (on) this.pop()
    return on
  },
  rustle(v = 0.3) {
    play('paper2', Math.min(1, v * 2.2), 1, 120)
  },
  touch(v = 0.5) {
    play('paper', v, 1.05, 90)
  },
  page() {
    play('page', 0.7, 1, 200)
  },
  snip(n = 1) {
    for (let i = 0; i < n; i++) play('snip', 0.75, 1 + i * 0.06, 0, i * 0.17)
  },
  thud(v = 0.6, x?: number) {
    play(v > 0.45 ? 'knock' : 'card', 0.35 + v * 0.55, 0.9 + (1 - v) * 0.2, 70, 0, panX(x))
  },
  whoosh() {
    play('swish', 0.55, 1, 120)
  },
  fabric(v = 0.5, x?: number) {
    play(Math.random() < 0.5 ? 'fabric' : 'fabric2', Math.min(0.9, 0.18 + v * 0.7), 0.9 + v * 0.25, 110, 0, panX(x))
  },
  land() {
    play('fabric2', 0.7, 0.8)
  },
  pop() {
    play('on', 0.5)
  },
  click() {
    play('cord', 0.7)
    play('on', 0.5, 0.9, 0, 0.06)
  },
  print() {
    for (let i = 0; i < 5; i++) play('ratchet', 0.5, 0.95 + (i % 2) * 0.08, 0, i * 0.38)
  },
  chalk() {
    play('chalk', 0.45, 1, 400)
  },
  erase() {
    play('erase', 0.5, 1, 400)
  },
  type() {
    play('type', 0.4, 1, 300)
  },
  glitch() {
    play('glitch', 0.6)
  },
  tape() {
    play('tape', 0.35, 1.1, 300)
  },
}
