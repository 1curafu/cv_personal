import type { Button, Pile } from '@/lib/buttonPile'
import { BUTTON_FS, BUTTON_VS, SHADOW_FS, SHADOW_VS } from './shaders'

type Program = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null>; a: Record<string, number> }

const TILE = 512
const COLS = 8
const SEGMENTS = 56

function program(g: WebGLRenderingContext, vs: string, fs: string, attributes: string[]): Program {
  const p = g.createProgram()
  for (const [type, src] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]] as const) {
    const s = g.createShader(type)
    if (!s) throw new Error('no shader')
    g.shaderSource(s, src)
    g.compileShader(s)
    if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(s) ?? 'shader')
    g.attachShader(p, s)
  }
  g.linkProgram(p)
  const u: Program['u'] = {}
  const n = Number(g.getProgramParameter(p, g.ACTIVE_UNIFORMS)) || 0
  for (let i = 0; i < n; i++) {
    const name = g.getActiveUniform(p, i)?.name
    if (name) u[name] = g.getUniformLocation(p, name)
  }
  return { p, u, a: Object.fromEntries(attributes.map(k => [k, g.getAttribLocation(p, k)])) }
}

/** A button turned on a lathe: flat back, round edge, raised rim for the name, dish with the holes. */
function lathe() {
  // Only the curved parts need subdivisions. Keep a flat ring either side of each bevel.
  const profile: [r: number, z: number][] = [[0, -0.07], [0.82, -0.07], [0.89, -0.07]]
  for (let i = 1; i <= 8; i++) {
    const t = (i / 8) * Math.PI
    profile.push([0.89 + 0.11 * Math.sin(t), 0.045 - 0.115 * Math.cos(t)])
  }
  profile.push([0.8, 0.171], [0.74, 0.174], [0.63, 0.166], [0.59, 0.16],
    [0.565, 0.146], [0.515, 0.084], [0.49, 0.07], [0.44, 0.07], [0, 0.07])
  const vertices: number[] = []
  const index: number[] = []
  profile.forEach(([r, z], j) => {
    const a = profile[Math.max(0, j - 1)]
    const b = profile[Math.min(profile.length - 1, j + 1)]
    const dr = b[0] - a[0]
    const dz = b[1] - a[1]
    const l = Math.hypot(dr, dz) || 1
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = (i / SEGMENTS) * Math.PI * 2
      vertices.push(Math.cos(t) * r, Math.sin(t) * r, z, (Math.cos(t) * dz) / l, (Math.sin(t) * dz) / l, -dr / l)
    }
  })
  const row = SEGMENTS + 1
  for (let j = 0; j < profile.length - 1; j++)
    for (let i = 0; i < SEGMENTS; i++) {
      const k = j * row + i
      index.push(k, k + 1, k + row, k + 1, k + row + 1, k + row)
    }
  return { vertices: new Float32Array(vertices), index: new Uint16Array(index) }
}

/** Draws the buttons and their shadows. Gets everything back by itself when the browser takes the GPU away. */
export class ButtonPainter {
  /** how dark the shadows are: less on the light page */
  shade = 0.82
  private g: WebGLRenderingContext | null = null
  private body!: Program
  private shadow!: Program
  private mesh!: { v: WebGLBuffer | null; i: WebGLBuffer | null; q: WebGLBuffer | null; n: number }
  private atlas: WebGLTexture | null = null
  private grain: WebGLTexture | null = null
  private rows: number
  /** half the angle each name takes on the rim: the engraving starts at its first letter */
  private half: number[] = []
  private waiting: ReturnType<typeof setTimeout> | undefined

  constructor(
    private canvas: HTMLCanvasElement,
    private names: string[],
    private font: string,
    private onReady: () => void,
    private onGone: () => void,
  ) {
    this.rows = Math.max(1, 2 ** Math.ceil(Math.log2(names.length / COLS)))
    canvas.addEventListener('webglcontextlost', this.lost)
    canvas.addEventListener('webglcontextrestored', this.restored)
    this.setup()
  }

  private lost = (e: Event) => {
    e.preventDefault()
    this.g = null
    // a lost canvas is painted white by the browser
    this.canvas.style.visibility = 'hidden'
    this.await()
  }
  /** After two crashes in a row a browser may not give the GPU back for minutes. */
  private await() {
    clearTimeout(this.waiting)
    this.waiting = setTimeout(() => (document.hidden ? this.await() : this.onGone()), 4000)
  }
  private restored = () => {
    clearTimeout(this.waiting)
    try {
      this.setup()
    } catch {
      return this.onGone()
    }
    this.canvas.style.visibility = ''
    this.onReady()
  }

  private setup() {
    const g = this.canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true })
    if (!g) throw new Error('no WebGL')
    this.body = program(g, BUTTON_VS, BUTTON_FS, ['p', 'n'])
    this.shadow = program(g, SHADOW_VS, SHADOW_FS, ['q'])
    const { vertices, index } = lathe()
    const fill = (target: number, data: BufferSource) => {
      const b = g.createBuffer()
      g.bindBuffer(target, b)
      g.bufferData(target, data, g.STATIC_DRAW)
      return b
    }
    this.mesh = {
      v: fill(g.ARRAY_BUFFER, vertices),
      q: fill(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])),
      i: fill(g.ELEMENT_ARRAY_BUFFER, index),
      n: index.length,
    }
    this.atlas = g.createTexture()
    g.bindTexture(g.TEXTURE_2D, this.atlas)
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, COLS * TILE, this.rows * TILE, 0, g.RGBA, g.UNSIGNED_BYTE, null)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
    const c = document.createElement('canvas')
    c.width = c.height = TILE
    const x = c.getContext('2d')
    if (!x) throw new Error('no canvas')
    this.names.forEach((name, i) => {
      this.half[i] = this.letter(x, name)
      g.texSubImage2D(g.TEXTURE_2D, 0, (i % COLS) * TILE, Math.floor(i / COLS) * TILE, g.RGBA, g.UNSIGNED_BYTE, c)
    })
    g.generateMipmap(g.TEXTURE_2D)
    // A tile of value noise replaces four hashes per octave per fragment.
    this.grain = g.createTexture()
    g.activeTexture(g.TEXTURE1)
    g.bindTexture(g.TEXTURE_2D, this.grain)
    const grain = new Uint8Array(256 * 256)
    let state = 17
    for (let i = 0; i < grain.length; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) | 0
      grain[i] = state >>> 24
    }
    g.texImage2D(g.TEXTURE_2D, 0, g.LUMINANCE, 256, 256, 0, g.LUMINANCE, g.UNSIGNED_BYTE, grain)
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
    g.useProgram(this.body.p)
    g.uniform1i(this.body.u.grain, 1)
    g.activeTexture(g.TEXTURE0)
    this.g = g
  }

  /** The name along the top of the rim, a row of punched dots along the rest. Returns half its angle. */
  private letter(x: CanvasRenderingContext2D, name: string) {
    x.setTransform(1, 0, 0, 1, 0, 0)
    x.fillStyle = '#000'
    x.fillRect(0, 0, TILE, TILE)
    x.translate(TILE / 2, TILE / 2)
    x.fillStyle = x.strokeStyle = '#fff'
    x.lineWidth = 2.6
    x.textAlign = 'center'
    x.textBaseline = 'alphabetic'
    const R = 160
    const mid = R + 14
    let size = 88
    let widths: number[]
    let wide: number
    do {
      x.font = `700 ${size}px ${this.font}`
      widths = [...name].map(ch => x.measureText(ch).width + 3)
      wide = widths.reduce((a, b) => a + b, 0)
      size -= 2
    } while (wide > R * 4.15 && size > 20)
    let at = -wide / 2 / mid
    ;[...name].forEach((ch, i) => {
      const w = widths[i] / mid
      x.save()
      x.rotate(at + w / 2)
      x.fillText(ch, 0, -R)
      x.strokeText(ch, 0, -R)
      x.restore()
      at += w
    })
    const from = at + 0.2
    const to = Math.PI * 2 - at - 0.2
    const n = Math.floor((to - from) / 0.145)
    for (let k = 0; k <= n; k++) {
      const q = from + ((to - from) * k) / Math.max(1, n)
      x.beginPath()
      x.arc(Math.sin(q) * 188, -Math.cos(q) * 188, 5, 0, 7)
      x.fill()
    }
    return at
  }

  draw(pile: Pile) {
    const g = this.g
    if (!g) return
    const { W, H } = pile.scene
    g.viewport(0, 0, this.canvas.width, this.canvas.height)
    g.clearColor(0, 0, 0, 0)
    g.depthRange(0, 1)
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT)
    g.enable(g.BLEND)
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
    const rank = (b: Button) => (b === pile.held ? 2 : 0) + (b.sew ? 1 : 0) + (b.lift > 0.2 && !b.sew ? 0.5 : 0)
    const list = pile.buttons.filter(b => b.wait <= 0).sort((a, b) => rank(a) - rank(b) || a.i - b.i)
    list.forEach((b, i) => {
      const size = b.r * (1 + b.lift * 0.05)
      this.drawShadow(g, b, size, W, H)
      // each button has a slice of the depth range to itself, so neighbours never cut into each other
      g.depthRange(1 - (i + 1) / (list.length + 1), 1 - i / (list.length + 1))
      this.drawButton(g, pile, b, size, W, H)
    })
  }

  private drawShadow(g: WebGLRenderingContext, b: Button, size: number, W: number, H: number) {
    const { p, u, a } = this.shadow
    g.useProgram(p)
    g.disable(g.DEPTH_TEST)
    g.disable(g.CULL_FACE)
    g.bindBuffer(g.ARRAY_BUFFER, this.mesh.q)
    g.disableVertexAttribArray(1)
    g.enableVertexAttribArray(a.q)
    g.vertexAttribPointer(a.q, 2, g.FLOAT, false, 0, 0)
    g.uniform2f(u.size, W, H)
    const flat = 0.35 + 0.65 * Math.abs(Math.cos(Math.hypot(b.tx, b.ty)))
    const cast = (big: number, x: number, y: number, k: number, edge: number) => {
      g.uniform2f(u.c, b.x + x, b.y + y)
      g.uniform1f(u.R, size * big)
      g.uniform1f(u.k, k * this.shade * flat)
      g.uniform1f(u.e, edge)
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
    }
    cast(1.04, 5, 7, 0.75, 0.16)
    cast(1.2 + b.lift * 0.15, 11 + b.lift * 16, 17 + b.lift * 30, 0.5, 0.5)
  }

  private drawButton(g: WebGLRenderingContext, pile: Pile, b: Button, size: number, W: number, H: number) {
    const { p, u, a } = this.body
    g.useProgram(p)
    g.enable(g.DEPTH_TEST)
    g.enable(g.CULL_FACE)
    g.frontFace(g.CW) // screen y is flipped by the vertex shader
    g.bindBuffer(g.ARRAY_BUFFER, this.mesh.v)
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.mesh.i)
    g.enableVertexAttribArray(a.p)
    g.enableVertexAttribArray(a.n)
    g.vertexAttribPointer(a.p, 3, g.FLOAT, false, 24, 0)
    g.vertexAttribPointer(a.n, 3, g.FLOAT, false, 24, 12)
    // turned in the plane by `a`, then tilted around the axis (tx, ty)
    const th = Math.hypot(b.tx, b.ty)
    const kx = th > 1e-4 ? b.tx / th : 1
    const ky = th > 1e-4 ? b.ty / th : 0
    const C = Math.cos(th)
    const S = Math.sin(th)
    const D = 1 - C
    const ca = Math.cos(b.a)
    const sa = Math.sin(b.a)
    const tilt = (x: number, y: number) => [(C + kx * kx * D) * x + kx * ky * D * y, kx * ky * D * x + (C + ky * ky * D) * y, -ky * S * x + kx * S * y]
    g.uniformMatrix3fv(u.M, false, [...tilt(ca, sa), ...tilt(-sa, ca), ky * S, -kx * S, C])
    g.uniform2f(u.size, W, H)
    g.uniform2f(u.c, b.x, b.y - b.lift * 5)
    g.uniform1f(u.R, size)
    g.uniform1f(u.z, b.lift * 14)
    g.uniform2f(u.tile, b.i % COLS, Math.floor(b.i / COLS))
    g.uniform2f(u.tiles, COLS, this.rows)
    g.uniform2f(u.lamp, pile.lamp[0], pile.lamp[1])
    g.uniform1f(u.kind, b.made)
    g.uniform1f(u.seed, b.seed)
    g.uniform1f(u.lit, b.glow)
    g.uniform1f(u.cut, b.cut)
    g.uniform1f(u.hf, this.half[b.i])
    g.uniform1f(u.run, b.run)
    g.drawElements(g.TRIANGLES, this.mesh.n, g.UNSIGNED_SHORT, 0)
  }

  destroy() {
    clearTimeout(this.waiting)
    this.canvas.removeEventListener('webglcontextlost', this.lost)
    this.canvas.removeEventListener('webglcontextrestored', this.restored)
    const g = this.g
    this.g = null
    if (!g) return
    // a page may only hold a few contexts, but React mounts twice in development: free the
    // memory and leave the context itself to the canvas
    g.deleteTexture(this.atlas)
    g.deleteTexture(this.grain)
    g.deleteBuffer(this.mesh.v)
    g.deleteBuffer(this.mesh.i)
    g.deleteBuffer(this.mesh.q)
    g.deleteProgram(this.body.p)
    g.deleteProgram(this.shadow.p)
  }
}
