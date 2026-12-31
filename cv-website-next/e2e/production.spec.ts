import { expect, test } from '@playwright/test'

test('Latin and Cyrillic text use local WOFF2 files, including display italics', async ({ page }) => {
  const fonts: string[] = []
  page.on('request', req => {
    if (req.resourceType() === 'font' || /fonts\.(googleapis|gstatic)\.com/.test(req.url())) fonts.push(req.url())
  })
  const res = await page.goto('/ua/simple')
  expect(res?.headers()['x-powered-by']).toBeUndefined()
  expect(res?.headers()['content-security-policy']).toContain("font-src 'self'")
  const loaded = await page.evaluate(async () => {
    const styles = ['500 24px "Cormorant Garamond Variable"', 'italic 600 24px "Cormorant Garamond Variable"', '700 24px "Manrope Variable"']
    return Promise.all(styles.map(async style => (await document.fonts.load(style, 'Atelier Zürich Ґудзик Їжак Ё')).length))
  })
  for (const count of loaded) expect(count).toBeGreaterThanOrEqual(2)
  const { origin } = new URL(page.url())
  expect(fonts.length).toBeGreaterThanOrEqual(6)
  for (const url of fonts) expect(new URL(url).origin).toBe(origin)
})

test('private API responses are never cached, including invalid requests', async ({ request, baseURL }) => {
  for (const endpoint of ['ask', 'tailor', 'contact']) {
    const res = await request.post('/api/' + endpoint, { headers: { origin: new URL(baseURL!).origin, 'content-type': 'application/json' }, data: 'null' })
    expect(res.status()).toBe(400)
    expect(res.headers()['cache-control']).toContain('no-store')
    expect(res.headers()['x-content-type-options']).toBe('nosniff')
  }
})
