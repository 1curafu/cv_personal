import { expect, test, type Page } from '@playwright/test'

/** Bugs found in the audit of 21 Dec 2026: each of these once broke the desk or the magazine. */

const desk = async (page: Page, path = '/en#desk') => {
  await page.goto(path)
  await expect(page.locator('.desk')).toHaveClass(/live/, { timeout: 15_000 })
  await page.waitForTimeout(900)
}
const nav = (page: Page, key: string) => page.locator(`.tapenav [data-go="${key}"]`).evaluate(el => (el as HTMLElement).click())
const cam = (page: Page) => page.locator('.desk .world').evaluate(el => (el as HTMLElement).style.transform)

test('the desk stays awake when the window is resized or the phone is turned', async ({ page }) => {
  await desk(page)
  for (const [width, height] of [[1100, 760], [1100, 860], [390, 844], [844, 390], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(900)
    await expect(page.locator('.desk')).toHaveClass(/live/)
  }
  // the whole desk is in view again, framed for the real window
  expect(await cam(page)).toContain('scale(0.486486)')
})

test('the CV opens over another panel, and not after the visitor has moved on', async ({ page }) => {
  await desk(page)
  await nav(page, 'cv')
  await page.waitForTimeout(500)
  await nav(page, 'overview')
  await page.waitForTimeout(3200)
  await expect(page.locator('.desk')).not.toHaveClass(/p-open/)

  await page.reload()
  await page.goto('/de#desk')
  await expect(page.locator('.desk')).toHaveClass(/live/, { timeout: 15_000 })
  await nav(page, 'ask')
  await expect(page.locator('#desk-pno')).toContainText('09')
  await nav(page, 'cv')
  await expect(page.locator('#desk-pno')).toContainText('10', { timeout: 6_000 })
})

test('a language switch keeps the open panel and the printed CV', async ({ page }) => {
  await desk(page)
  await nav(page, 'cv')
  await expect(page.locator('#desk-pno')).toContainText('10', { timeout: 6_000 })
  await page.locator('.lm-btn[aria-haspopup]').evaluate(el => (el as HTMLElement).click())
  await page.locator('.lm-card button[lang="ru"]').evaluate(el => (el as HTMLElement).click())
  await page.waitForURL('**/ru')
  await expect(page.locator('.desk')).toHaveClass(/p-open/, { timeout: 6_000 })
  await expect(page.locator('#desk-pno')).toContainText('10')
})

test('Back works after opening the desk directly, and the address stays clean', async ({ page }) => {
  await desk(page)
  await page.locator('#it-parity').click()
  await page.waitForURL('**/work/parity')
  await page.waitForTimeout(1200)
  await page.goBack()
  await expect(page.locator('.desk')).toHaveClass(/live/, { timeout: 10_000 })
  await page.waitForTimeout(900)
  await page.locator('#it-parity').click()
  await page.waitForURL('**/work/parity')
  await page.waitForTimeout(1200)
  await page.keyboard.press('Escape')
  await expect(page.locator('.desk')).toHaveClass(/live/, { timeout: 10_000 })
  expect(new URL(page.url()).hash).toBe('')
})

test('quick pulls of the lamp cord all count', async ({ page }) => {
  await desk(page)
  const box = (await page.locator('.cord .ck').boundingBox())!
  for (let i = 0; i < 2; i++) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await page.waitForTimeout(350)
  }
  await page.waitForTimeout(1500)
  await expect(page.locator('.desk')).toHaveClass(/night/)
  // the keyboard is even faster: three presses end on light
  await page.locator('.cord').focus()
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Enter')
    await page.waitForTimeout(250)
  }
  await page.waitForTimeout(1500)
  await expect(page.locator('.desk')).not.toHaveClass(/night/)
})

test('dragging the page in the middle moves the desk, a click still opens it', async ({ page }) => {
  await desk(page)
  const before = await cam(page)
  await page.mouse.move(720, 440)
  await page.mouse.down()
  await page.mouse.move(640, 400, { steps: 6 })
  await page.mouse.up()
  await page.waitForTimeout(1200)
  expect(await cam(page)).not.toBe(before)
  await expect(page.locator('.desk')).not.toHaveClass(/p-open/)
  await page.mouse.click(620, 400)
  await expect(page.locator('#desk-pno')).toContainText('00')
})

test('the magazine keeps the chapter through a resize, and the exact place on Back', async ({ page }) => {
  const top = (id: string) =>
    page.evaluate(id => {
      const n = document.getElementById(id)!
      const s = n.parentElement!.classList.contains('pin-spacer') ? n.parentElement! : n
      return Math.abs(Math.round(s.getBoundingClientRect().top))
    }, id)
  await page.goto('/en/simple#ch4')
  await expect.poll(() => top('ch4'), { timeout: 8_000 }).toBeLessThan(4)
  await page.waitForTimeout(1000)
  for (const [width, height] of [[1100, 760], [390, 844], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(1200)
    expect(await top('ch4')).toBeLessThan(12)
  }

  await page.goto('/en/simple#ch2')
  await page.waitForTimeout(2500)
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 400)
  await page.waitForTimeout(1500)
  const y = await page.evaluate(() => scrollY)
  await page.locator('a.hang[href*="agent-island"]').click({ force: true })
  await page.waitForURL('**/work/agent-island')
  await page.waitForTimeout(800)
  await page.goBack()
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 8_000 }).toBeGreaterThan(y - 12)
  await page.waitForTimeout(1200)
  expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(12)
})

test('both covers of the magazine follow the theme, and the language card stays readable', async ({ page }) => {
  // relative luminance of a computed rgb() colour
  const lum = (sel: string, prop: 'color' | 'backgroundColor') =>
    page.locator(sel).first().evaluate((el, p) => {
      const [r, g, b] = getComputedStyle(el)[p as 'color'].match(/[\d.]+/g)!.map(v => ((+v / 255 + 0.055) / 1.055) ** 2.4)
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }, prop)
  const contrast = async (text: string, on: string) => {
    const [a, b] = [await lum(text, 'color'), await lum(on, 'backgroundColor')].sort((x, y) => y - x)
    return (a + 0.05) / (b + 0.05)
  }
  const seen: number[][] = []
  for (const theme of ['dark', 'light']) {
    await page.addInitScript(t => localStorage.setItem('theme', t), theme)
    await page.goto('/en/simple')
    await page.waitForTimeout(1200)
    seen.push([await lum('.cover-page', 'backgroundColor'), await lum('.backcover', 'backgroundColor')])
    expect(await contrast('.cover-page', '.cover-page')).toBeGreaterThan(7)
    expect(await contrast('.backcover', '.backcover')).toBeGreaterThan(4.5)
    await page.locator('.lm-btn[aria-haspopup]').click()
    expect(await contrast('.lm-card button[lang="de"]', '.lm-card')).toBeGreaterThan(7)
  }
  expect(seen[1][0]).toBeGreaterThan(seen[0][0] + 0.5)
  expect(seen[1][1]).toBeGreaterThan(seen[0][1] + 0.1)
})

test('the way back from the simple version leads to the same place in the story', async ({ page }) => {
  await page.goto('/en')
  await page.waitForTimeout(1500)
  for (const f of [0, 0.4]) {
    const y = await page.evaluate(f => {
      const to = Math.round((document.documentElement.scrollHeight - innerHeight) * f)
      scrollTo({ top: to, behavior: 'instant' })
      return to
    }, f)
    await page.waitForTimeout(800)
    await page.locator('a[href="/en/simple"]').first().evaluate(el => (el as HTMLElement).click())
    await page.waitForURL('**/simple')
    await page.waitForTimeout(800)
    await page.locator('a[href="/en#desk"]').first().evaluate(el => (el as HTMLElement).click())
    await page.waitForURL(u => !u.pathname.includes('simple'))
    await page.waitForTimeout(1500)
    await expect(page.locator('.desk')).not.toHaveClass(/live/)
    expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThan(12)
  }
})

test('the scenes still follow the scroll after coming back, a language switch and a replay', async ({ page }) => {
  const era = () => page.locator('.desk .site').evaluateAll(l => l.findIndex(e => getComputedStyle(e).visibility === 'visible'))
  const to = async (f: number) => {
    await page.evaluate(f => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * f, behavior: 'instant' }), f)
    await page.waitForTimeout(200)
  }
  const follows = async () => {
    await to(0.48)
    await expect.poll(era, { timeout: 4_000 }).toBe(2)
    await to(0.12)
    await expect.poll(era, { timeout: 4_000 }).toBe(0)
  }
  const thereAndBack = async () => {
    await page.locator('a[href="/en/simple"]').first().evaluate(el => (el as HTMLElement).click())
    await page.waitForURL('**/simple')
    await page.waitForTimeout(900)
    await page.locator('a[href="/en#desk"]').first().evaluate(el => (el as HTMLElement).click())
    await page.waitForURL(u => !u.pathname.includes('simple'))
    await page.waitForTimeout(1500)
  }
  await page.goto('/en')
  await page.waitForTimeout(1500)
  await thereAndBack()
  await follows()

  await desk(page)
  await thereAndBack()
  await expect(page.locator('.desk')).toHaveClass(/live/)
  await page.evaluate(() => dispatchEvent(new Event('atelier:replay')))
  await expect(page.locator('.desk')).not.toHaveClass(/live/, { timeout: 6_000 })
  await expect.poll(() => page.evaluate(() => scrollY), { timeout: 6_000 }).toBe(0)
  await follows()

  await page.locator('.lm-btn[aria-haspopup]').evaluate(el => (el as HTMLElement).click())
  await page.locator('.lm-card button[lang="ru"]').evaluate(el => (el as HTMLElement).click())
  await page.waitForURL('**/ru')
  await page.waitForTimeout(1500)
  await follows()
})

test('the phone in the magazine walks through the real screens of the app', async ({ page }) => {
  await page.goto('/en/simple')
  await page.waitForTimeout(2000)
  const top = await page.locator('#fc').evaluate(el => el.getBoundingClientRect().top + scrollY)
  const on = (k: string) => page.locator(`#phone [data-scr="${k}"]`)
  for (const [far, screen, lit] of [[0.45, 'add', 0], [1.15, 'today', 1], [1.5, 'look', 2], [0.45, 'add', 0]] as const) {
    await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), top + (page.viewportSize()?.height ?? 900) * far)
    await expect(on(screen)).toHaveCSS('visibility', 'visible', { timeout: 4_000 })
    await expect.poll(() => page.locator('#fc .steps li > :first-child').evaluateAll(l => l.map(e => +getComputedStyle(e).opacity > 0.9))).toEqual([0, 1, 2].map(i => i === lit))
  }
})

test('Back returns to the live desk on a slow device too', async ({ page }) => {
  await desk(page)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 })
  await page.locator('#it-parity').click()
  await page.waitForURL('**/work/parity')
  await page.waitForTimeout(1200)
  await page.goBack()
  await expect(page.locator('.desk')).toHaveClass(/live/, { timeout: 10_000 })
})

test('the CV clears the desk before it prints, so the printer can be seen', async ({ page }) => {
  await desk(page)
  await nav(page, 'ask')
  await expect(page.locator('.desk')).toHaveClass(/p-open/)
  await nav(page, 'cv')
  await expect(page.locator('.desk')).not.toHaveClass(/p-open/, { timeout: 1_000 })
  await expect(page.locator('#it-printer .printer')).toHaveClass(/busy/)
  await expect(page.locator('#desk-pno')).toContainText('10', { timeout: 6_000 })
  await expect(page.locator('.desk')).toHaveClass(/p-open/)
})

test('without a known commit the desk leaves the row out', async ({ page }) => {
  await page.route('**/api/commit', r => r.fulfill({ json: { msg: null } }))
  await desk(page)
  await expect(page.locator('#lcm')).toBeHidden()
})

test('the phone cover shows both teasers, clear of the photo and of each other', async ({ page }) => {
  for (const [width, height] of [[320, 568], [390, 760], [430, 800]]) {
    await page.setViewportSize({ width, height })
    for (const lang of ['en', 'de', 'ru', 'ua']) {
      await page.goto(`/${lang}/simple`)
      await page.waitForTimeout(2600)
      const gaps = await page.evaluate(() => {
        const r = (s: string) => document.querySelector(s)!.getBoundingClientRect()
        const [img, l, rt, mid] = ['#coverPage img', '[data-cl="l"]', '[data-cl="r"]', '[data-cl="b"]'].map(r)
        const [first, last] = ['#mast span:first-child', '#mast span:last-child'].map(r)
        return [l.top - img.bottom, rt.top - img.bottom, rt.left - l.right, mid.top - Math.max(l.bottom, rt.bottom), innerHeight - mid.bottom, l.left, innerWidth - rt.right, first.left, innerWidth - last.right]
      })
      for (const g of gaps) expect(g, `${lang} ${width}px: ${gaps.map(Math.round)}`).toBeGreaterThan(4)
    }
  }
})

test('switching from the live desk to the simple version lands at the top of the cover', async ({ page }) => {
  await desk(page)
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(2000)
  await page.locator('header a[href="/en/simple"]').click()
  await page.waitForURL('**/simple')
  await page.waitForTimeout(1500)
  expect(await page.evaluate(() => scrollY)).toBe(0)
  const coverTop = await page.locator('#cover').evaluate(el => Math.abs(Math.round(el.getBoundingClientRect().top)))
  expect(coverTop).toBeLessThan(4)
})

test('the cover portrait aligns its foreground cutout over KHIMICH and keeps the face clear', async ({ page }) => {
  for (const [width, height] of [[1512, 820], [1440, 900], [1920, 1080], [1280, 720]]) {
    await page.setViewportSize({ width, height })
    await page.goto('/en/simple')
    await page.waitForTimeout(2600)
    const m = await page.evaluate(() => {
      const bg = document.querySelector('#coverPage img:not(.cover-fg)')!.getBoundingClientRect()
      const fg = document.querySelector('#coverPage img.cover-fg')!.getBoundingClientRect()
      const mast = document.querySelector('#mast')!.getBoundingClientRect()
      const z = (s: string) => Number(getComputedStyle(document.querySelector(s)!).zIndex)
      // overlap of the masthead bottom into the photo box (0..1 of natural portrait height)
      const natH = bg.width * (1559 / 1140)
      const overlapFrac = (mast.bottom - bg.top) / natH
      return {
        dx: Math.abs(bg.left - fg.left),
        dy: Math.abs(bg.top - fg.top),
        dw: Math.abs(bg.width - fg.width),
        dh: Math.abs(bg.height - fg.height),
        zOrder: z('#coverPage img.cover-fg') > z('#mast') && z('#mast') > z('#coverPage img:not(.cover-fg)'),
        overlapFrac,
      }
    })
    expect(m.dx).toBeLessThan(1)
    expect(m.dy).toBeLessThan(1)
    expect(m.dw).toBeLessThan(1)
    expect(m.dh).toBeLessThan(1)
    expect(m.zOrder).toBe(true)
    // Masthead stays above the eyes (~0.20 of portrait height)
    expect(m.overlapFrac).toBeLessThan(0.2)
  }
})
