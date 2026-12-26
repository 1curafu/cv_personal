import { expect, test } from '@playwright/test'

async function scrollToDesk(page: import('@playwright/test').Page) {
  const maxY = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)
  await page.evaluate(y => window.scrollTo(0, y), maxY)
  await expect(page.locator('.desk')).toHaveClass(/live/, { timeout: 10_000 })
}

test.describe('Atelier Khimich smoke suite', () => {
  test('story grows into the live desk and scrolls back to the start', async ({ page }) => {
    const errs: string[] = []
    page.on('pageerror', e => errs.push(String(e)))

    await page.goto('/en', { waitUntil: 'networkidle' })
    await expect(page.locator('.ttl')).toBeVisible()

    await scrollToDesk(page)
    await expect(page.locator('#lcm-meta')).not.toHaveText('')

    // Scroll back to start puts the desk to sleep
    await page.evaluate(() => window.scrollTo({ top: 0 }))
    await expect(page.locator('.desk')).not.toHaveClass(/live/, { timeout: 8_000 })
    expect(errs).toEqual([])
  })

  test('desk panels, printer, scissors, tour, lamp cord and 2022 easter egg', async ({ page }) => {
    const errs: string[] = []
    page.on('pageerror', e => errs.push(String(e)))

    await page.goto('/en', { waitUntil: 'networkidle' })
    await scrollToDesk(page)

    // Panel opens via tape nav and closes on Esc
    await page.click('.tapenav button[data-go="fc"]')
    await expect(page.locator('.panel')).toHaveAttribute('aria-modal', 'true')
    await page.keyboard.press('Escape')
    await expect(page.locator('.panel')).toBeHidden()

    // Ask the atelier (persists across panel switches)
    await page.click('.tapenav button[data-go="ask"]')
    await expect(page.locator('.panel')).toHaveAttribute('aria-modal', 'true')
    await page.locator('.panel .sugg button').first().click()
    await expect(page.locator('.panel .ans')).not.toHaveClass(/empty/, { timeout: 8_000 })
    await page.click('.tapenav button[data-go="fc"]')
    await page.click('.tapenav button[data-go="ask"]')
    await expect(page.locator('.panel .ans')).not.toHaveClass(/empty/)
    await page.keyboard.press('Escape')
    await expect(page.locator('.panel')).toBeHidden()

    // Printer prints and opens CV panel
    await page.click('.tapenav button[data-go="cv"]')
    await expect(page.locator('.panel')).toHaveAttribute('aria-modal', 'true', { timeout: 8_000 })
    await page.keyboard.press('Escape')
    await expect(page.locator('.panel')).toBeHidden()

    // Tour starts and skips cleanly
    await page.click('.tourtag')
    await expect(page.locator('.tourcap')).toBeVisible()
    await page.waitForTimeout(700)
    await page.click('.tourcap button')
    await expect(page.locator('.tourcap')).toBeHidden()

    // Lamp cord flips theme
    const wasLight = await page.evaluate(() => document.documentElement.classList.contains('light'))
    await page.locator('.cord').click({ force: true })
    await page.waitForTimeout(900)
    const nowLight = await page.evaluate(() => document.documentElement.classList.contains('light'))
    expect(nowLight).not.toBe(wasLight)
    await page.locator('.cord').click({ force: true })
    await page.waitForTimeout(900)

    // 2022 easter egg
    await page.keyboard.type('2022')
    await expect(page.locator('body')).toHaveClass(/y2k/)
    await page.keyboard.type('2022')
    await expect(page.locator('body')).not.toHaveClass(/y2k/)

    // Scissors cut the old CV directly from Overview (header must not block clicks)
    await page.keyboard.press('0')
    await page.waitForTimeout(900)
    const scBox = await page.locator('#it-scissors').boundingBox()
    expect(scBox).not.toBeNull()
    await page.mouse.click(scBox!.x + scBox!.width / 2, scBox!.y + scBox!.height / 2)
    await expect(page.locator('body')).toHaveClass(/scissors/)
    await page.waitForTimeout(1000)
    const oldBox = await page.locator('#it-oldcv').boundingBox()
    expect(oldBox).not.toBeNull()
    await page.mouse.move(oldBox!.x - 40, oldBox!.y + oldBox!.height / 2)
    await page.mouse.down()
    await page.mouse.move(oldBox!.x + oldBox!.width + 40, oldBox!.y + oldBox!.height / 2, { steps: 10 })
    await page.mouse.up()
    await expect(page.locator('#it-oldcv')).toHaveCount(0, { timeout: 5_000 })
    expect(errs).toEqual([])
  })

  test('project page matches garment-spec layout, navigates with arrows, and returns to desk on Esc', async ({ page }) => {
    await page.goto('/en/work/parity', { waitUntil: 'networkidle' })
    await expect(page.locator('h1.pj-t')).toContainText('Parity')
    await expect(page.locator('.pj-spec')).toBeVisible()
    await expect(page.locator('.pj-pts li')).toHaveCount(3)

    // Copy link shows paper-slip toast
    await page.click('.pj-link')
    await expect(page.locator('.slip')).toBeVisible()

    // ArrowRight goes to next project, Escape returns to live desk
    await page.keyboard.press('ArrowRight')
    await page.waitForURL('**/en/work/agent-island')
    await expect(page.locator('h1.pj-t')).toContainText('Agent Island')

    await page.keyboard.press('Escape')
    await page.waitForURL('**/en#desk')
    await expect(page.locator('.desk')).toHaveClass(/live/, { timeout: 10_000 })
  })

  test('plain CV tailors for a company and downloads a PDF', async ({ page }) => {
    await page.goto('/en/cv', { waitUntil: 'networkidle' })
    await expect(page.locator('h1')).toContainText('Mykhailo Khimich')

    await page.fill('.pl-tailor input', 'Collana AG')
    await page.click('.pl-tailor button[type="submit"]')
    await expect(page.locator('.pl-s.for h2')).toHaveText('Collana AG', { timeout: 8_000 })

    const dlPromise = page.waitForEvent('download')
    await page.locator('.pl-acts button').first().click()
    const dl = await dlPromise
    expect(dl.suggestedFilename()).toMatch(/Mykhailo-Khimich-CV-en-Collana-AG\.pdf/)
  })

  test('language menu switches locales and sets html lang=uk for ua', async ({ page }) => {
    await page.goto('/en/cv', { waitUntil: 'networkidle' })
    await page.locator('header button[aria-haspopup="menu"]').click()
    await page.locator('[role="menuitemradio"]', { hasText: 'Українська' }).click()
    await page.waitForURL('**/ua/cv')
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  })

  test('simple version (magazine) renders with h1 and zero horizontal overflow', async ({ page }) => {
    await page.goto('/en/simple', { waitUntil: 'networkidle' })
    await expect(page.locator('h1')).toHaveCount(1)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(1)
  })

  test('reduced motion wakes the desk directly without the story', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/en', { waitUntil: 'networkidle' })
    await expect(page.locator('.desk')).toHaveClass(/live/, { timeout: 5_000 })
    await expect(page.locator('.ttl')).toBeHidden()
  })

  test('SEO endpoints return 200', async ({ request }) => {
    for (const url of ['/robots.txt', '/sitemap.xml', '/api/weather', '/en/opengraph-image', '/de/opengraph-image', '/ru/opengraph-image', '/ua/opengraph-image']) {
      const res = await request.get(url)
      expect(res.status(), url).toBe(200)
    }
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).toContain('sitemap.xml')
  })

  test('regression guards: redirects, localized 404, Ask clear, Tour skip, Back to live desk, direct #ch2', async ({ page, request }) => {
    const errs: string[] = []
    page.on('pageerror', e => errs.push(String(e)))

    // /uk normalizes to /ua and uppercase /DE normalizes to /de
    const uk = await request.get('/uk', { maxRedirects: 0 })
    expect(uk.status()).toBe(307)
    expect(uk.headers()['location']).toBe('/ua')
    const deUp = await request.get('/DE/cv', { maxRedirects: 0 })
    expect(deUp.status()).toBe(307)
    expect(deUp.headers()['location']).toBe('/de/cv')

    // Localized 404 renders in German with back-to-desk link
    const nf = await page.goto('/de/gibts-nicht', { waitUntil: 'networkidle' })
    expect(nf?.status()).toBe(404)
    await expect(page.locator('h1')).toContainText('Nicht auf diesem Tisch')

    // Cursor tag stays silent during the story & .world is inert behind title card
    await page.goto('/en', { waitUntil: 'networkidle' })
    const worldInert = await page.evaluate(() => document.querySelector<HTMLElement>('.world')?.inert)
    expect(worldInert).toBe(true)
    const hdrBtn = await page.locator('header button').first().boundingBox()
    if (hdrBtn) await page.mouse.move(hdrBtn.x + hdrBtn.width / 2, hdrBtn.y + hdrBtn.height / 2)
    await expect(page.locator('.cur')).not.toHaveClass(/big/)

    // Scroll to desk: keyboard Enter opens .sheet, Ask input can be cleared, Tour Skip returns to Overview
    await scrollToDesk(page)
    await page.locator('.sheet').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('.panel')).toHaveAttribute('aria-modal', 'true')
    await page.keyboard.press('Escape')

    await page.click('.tapenav button[data-go="ask"]')
    await page.locator('.panel .sugg button').first().click()
    await expect(page.locator('.panel .ans')).not.toHaveClass(/empty/, { timeout: 8_000 })
    const askInput = page.locator('.panel input')
    await askInput.fill('')
    await expect(askInput).toHaveValue('')
    await page.keyboard.press('Escape')

    await page.click('.tourtag')
    await expect(page.locator('.tourcap')).toBeVisible()
    await page.waitForTimeout(500)
    await page.click('.tourcap button')
    await expect(page.locator('.tourcap')).toBeHidden()
    await expect(page.locator('.lp-name span').first()).toHaveText('Overview')

    // Open project from Work panel -> browser Back returns straight to live desk (not story start)
    await page.click('.tapenav button[data-go="work"]')
    await page.locator('.panel .pidx a').first().click()
    await page.waitForURL('**/en/work/parity', { timeout: 8_000 })
    await page.waitForTimeout(400)
    await page.goBack()
    await page.waitForURL('**/en', { timeout: 8_000 })
    await expect(page.locator('.desk')).toHaveClass(/live/, { timeout: 8_000 })

    // Direct load of /en/simple#ch2 scrolls cleanly to #ch2 after ScrollTrigger pins
    await page.goto('/en/simple#ch2', { waitUntil: 'networkidle' })
    await page.waitForTimeout(800)
    const ch2Top = await page.evaluate(() => Math.round(document.querySelector('#ch2')?.getBoundingClientRect().top ?? 9999))
    expect(Math.abs(ch2Top)).toBeLessThan(160)

    // Non-English CV page offers both localized PDF and PDF (EN)
    await page.goto('/de/cv', { waitUntil: 'networkidle' })
    await expect(page.locator('.pl-acts button', { hasText: 'PDF (EN)' })).toBeVisible()

    expect(errs).toEqual([])
  })
})
