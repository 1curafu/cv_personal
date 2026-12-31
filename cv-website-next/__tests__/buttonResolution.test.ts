import { skills } from '@/content/cv'
import { sceneFor } from '@/lib/buttonPile'
import { mountButtons } from '@/components/simple/buttons/mount'
import { drawGround } from '@/components/simple/buttons/haberdashery'

jest.mock('../components/simple/buttons/ButtonPainter', () => ({
  ButtonPainter: class {
    draw() {}
    destroy() {}
  },
}))
jest.mock('../components/simple/buttons/haberdashery', () => ({
  drawGround: jest.fn(),
  ThreadLayer: class {
    draw() {}
    redraw() {}
  },
}))
jest.mock('../lib/sound', () => ({ snd: { thud: jest.fn() } }))

test('a slow fall keeps CSS resolution and restores sharp lettering at rest', async () => {
  const canvas = () => document.createElement('canvas')
  const layers = { ground: canvas(), body: canvas(), thread: canvas() }
  const scene = sceneFor(1440, 160, 7)
  let frame: FrameRequestCallback
  const raf = jest.spyOn(window, 'requestAnimationFrame').mockImplementation(fn => {
    frame = fn
    return 1
  })
  const mounted = await mountButtons(layers, skills, scene, {
    still: false, light: false, serif: 'serif', sans: 'sans-serif',
    onHot: jest.fn(), onFallen: jest.fn(), onGone: jest.fn(),
  })
  try {
    mounted.relayout(scene)
    expect(drawGround).toHaveBeenCalledTimes(1)
    const full = layers.ground.width
    expect(full).toBeGreaterThan(1440)
    mounted.start()
    for (let i = 0; i < 30; i++) frame!(i * 50)
    expect(layers.body.width).toBe(1440)
    // Without a project selected the pile can still roll, then glint at 9 seconds.
    for (let i = 30; i < 320; i++) frame!(i * 50)
    expect(layers.body.width).toBe(full)
    expect(layers.body.height).toBe(layers.ground.height)
  } finally {
    mounted.destroy()
    raf.mockRestore()
  }
})
