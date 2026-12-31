import { expect, test } from '@playwright/test'
import { projects } from '../content/cv'
import { htmlLang, locales } from '../i18n/locales'

test('all five projects have a page, a hanger and a CV entry in every language', async ({ page, request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 640 })
  for (const lang of locales) {
    await page.goto(`/${lang}/simple`)
    const hangers = page.locator('a.hang')
    await expect(hangers).toHaveCount(5)
    for (const [i, p] of projects.entries()) {
      const url = `/${lang}/work/${p.slug}`
      await expect(hangers.nth(i)).toHaveAttribute('href', url)
      expect(sitemap).toContain(url)
    }
    await page.goto(`/${lang}/cv`)
    for (const p of projects) await expect(page.locator('main')).toContainText(p.name)
    for (const p of projects) {
      const response = await page.goto(`/${lang}/work/${p.slug}`)
      expect(response?.status()).toBe(200)
      await expect(page.locator('h1.pj-t')).toHaveText(p.name)
      await expect(page.locator('.pj-pts li')).toHaveCount(3)
      await expect(page.locator('.pj-acts a')).toHaveCount(1)
      if (p.code) await expect(page.locator('.pj-acts a')).toHaveAttribute('href', p.code)
      if (p.slug === 'zurich-invite') {
        await expect(page.locator('video track')).toHaveCount(4)
        await expect(page.locator(`track[srclang="${htmlLang(lang)}"]`)).toHaveCount(1)
      }
      expect(await page.evaluate(async () => {
        await document.fonts.ready
        return document.documentElement.scrollWidth - innerWidth
      }), `${lang}/${p.slug}`).toBeLessThanOrEqual(1)
    }
  }
  for (const slug of ['vela', 'trails', 'sky']) {
    expect(sitemap).not.toContain(`/work/${slug}`)
    expect((await request.get(`/en/work/${slug}`)).status()).toBe(404)
  }
})

test('the fourth polaroid opens the full film and video keys stay in the player', async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/ru#desk')
  await expect(page.locator('.desk')).toHaveClass(/live/)
  await expect(page.locator('.polaroid')).toHaveCount(5)
  await page.locator('#it-zurich-invite').click()
  await expect(page).toHaveURL(/\/ru\/work\/zurich-invite$/)
  const film = page.locator('video')
  await expect(film).toHaveAttribute('preload', 'none')
  await expect(film).toHaveAttribute('controls', '')
  await expect(film).toHaveAttribute('src', '/work/zurich-invite.mp4')
  const part = await request.get('/work/zurich-invite.mp4', { headers: { range: 'bytes=0-127' } })
  expect(part.status()).toBe(206)
  expect(part.headers()['content-type']).toContain('video/mp4')
  await film.focus()
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/work\/zurich-invite$/)
  await page.locator('h1').click()
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/\/ru\/work\/after-effects-video$/)
  await expect(page.locator('video')).toHaveAttribute('src', '/work/after-effects-video.mp4')
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/\/ru\/work\/parity$/)
})

test('project galleries support keyboard navigation, zoom and video seeking', async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  for (const [slug, count] of [['parity', 4], ['agent-island', 2], ['fitcheck-model', 4], ['after-effects-video', 4]] as const) {
    await page.goto(`/en/work/${slug}`)
    const thumbs = page.locator('.pj-strip button')
    await expect(thumbs).toHaveCount(count)
    const video = page.locator('video')
    if (slug === 'parity' || slug === 'after-effects-video') {
      await expect(video).toHaveAttribute('preload', 'none')
      const res = await request.get(`/work/${slug}.mp4`, { headers: { range: 'bytes=0-127' } })
      expect(res.status()).toBe(206)
    }
    await thumbs.first().focus()
    await page.keyboard.press('ArrowRight')
    await expect(thumbs.nth(1)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.pj-shot img')).toHaveJSProperty('complete', true)
    await page.locator('.pj-shot').click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.locator('img').click()
    await expect.poll(() => dialog.evaluate(el => el.scrollWidth)).toBeGreaterThan(390)
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL(new RegExp('/work/' + slug + '$'))
    for (const image of await page.locator('.pj-strip img').all()) {
      await expect.poll(() => image.evaluate(e => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    }
  }
})
