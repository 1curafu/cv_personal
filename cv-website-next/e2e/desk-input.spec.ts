import { expect, test, type Page } from '@playwright/test'

async function desk(page: Page) {
  await page.goto('/ru#desk')
  await expect(page.locator('.desk')).toHaveClass(/live/, { timeout: 15_000 })
  await expect(page.locator('.world')).not.toHaveClass(/mv/)
}

const camera = (page: Page) => page.locator('.world').evaluate(el => {
  const m = new DOMMatrix(getComputedStyle(el).transform)
  return { x: Math.round(m.e), y: Math.round(m.f), scale: m.a }
})

test('Shift + wheel pans both ways, native two-axis scrolling and Ctrl zoom still work', async ({ page }) => {
  await desk(page)
  const before = await camera(page)
  await page.mouse.move(720, 440)
  await page.keyboard.down('Shift')
  await page.mouse.wheel(0, 90)
  await expect.poll(() => camera(page)).toEqual({ ...before, x: before.x - 90 })
  await page.mouse.wheel(0, -90)
  await page.keyboard.up('Shift')
  await expect.poll(() => camera(page)).toEqual(before)
  await page.mouse.wheel(-50, 25)
  await expect.poll(() => camera(page)).toEqual({ ...before, x: before.x + 50, y: before.y - 25 })
  const stage = page.locator('.stage')
  // Already swapped by the OS, in lines rather than pixels.
  await stage.dispatchEvent('wheel', { deltaX: 3, deltaMode: 1, shiftKey: true })
  expect(await camera(page)).toEqual({ ...before, x: before.x + 2, y: before.y - 25 })
  await stage.dispatchEvent('wheel', { deltaY: -120, ctrlKey: true, clientX: 720, clientY: 440 })
  const after = await camera(page)
  expect(after.scale).toBeGreaterThan(before.scale)
  expect(after.scale).toBeLessThan(before.scale * 1.4)
})

test('one mouse move pans the sheet, middle drag pans across loose objects', async ({ page }) => {
  await desk(page)
  const before = await camera(page)
  await page.mouse.move(720, 440)
  await page.mouse.down()
  await page.mouse.move(810, 440)
  await page.mouse.up()
  expect(await camera(page)).toEqual({ ...before, x: before.x + 90 })
  await expect(page.locator('.desk')).not.toHaveClass(/p-open/)
  const photo = page.locator('#it-parity')
  const offset = () => photo.evaluate(el => getComputedStyle(el).transform)
  const initial = await offset()
  const r = (await photo.boundingBox())!
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2)
  await page.mouse.down({ button: 'middle' })
  await page.mouse.move(r.x + r.width / 2 - 90, r.y + r.height / 2, { steps: 5 })
  await page.mouse.up({ button: 'middle' })
  expect(await camera(page)).toEqual(before)
  expect(await offset()).toBe(initial)
  await expect(photo).not.toHaveClass(/held/)
  await expect(page.locator('html')).not.toHaveAttribute('data-cur', 'grab')
})

test('a normal wheel reaches the hidden end of the tape without moving the desk', async ({ page }) => {
  await page.setViewportSize({ width: 950, height: 760 })
  await desk(page)
  const before = await camera(page)
  const tape = page.locator('.tapenav')
  await tape.hover()
  await page.mouse.wheel(0, 600)
  await expect.poll(() => tape.evaluate(el => el.scrollLeft)).toBeGreaterThan(80)
  await page.mouse.wheel(0, -600)
  await expect.poll(() => tape.evaluate(el => el.scrollLeft)).toBe(0)
  expect(await camera(page)).toEqual(before)
})

test('all magazine projects remain reachable with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/ru/simple')
  const rail = page.locator('#rail')
  await expect(rail).toBeVisible()
  const clipped = await rail.evaluate(el => {
    const parent = el.closest('.rail-pin')!.getBoundingClientRect()
    return Array.from(el.querySelectorAll('.hang')).filter(item => {
      const r = item.getBoundingClientRect()
      return r.left < parent.left - 1 || r.right > parent.right + 1 || r.bottom > parent.bottom + 1
    }).length
  })
  expect(clipped).toBe(0)
})
