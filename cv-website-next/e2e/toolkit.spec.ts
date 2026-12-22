import { expect, test, type Page } from '@playwright/test'

/** Scrolls to the toolkit and waits until the first project has sewn itself on. */
async function open(page: Page, path = '/en/simple') {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(path)
  await page.waitForTimeout(1200)
  const tk = page.locator('.tk')
  for (let i = 0; i < 2; i++) {
    await tk.evaluate(e => scrollTo({ top: e.getBoundingClientRect().top + scrollY, behavior: 'instant' }))
    await page.waitForTimeout(400)
  }
  return { tk, errors }
}

test('the toolkit: buttons fall in, a project is sewn, everything can be reached by keyboard', async ({ page }) => {
  // without a graphics card the browser draws the buttons on the CPU
  test.slow()
  const { tk, errors } = await open(page)
  await expect(tk).toHaveAttribute('data-in', '')
  const projects = tk.getByRole('group').getByRole('button')
  await expect(projects).toHaveCount(5)
  await expect(projects.first()).toHaveAttribute('aria-pressed', 'true', { timeout: 40_000 })
  const said = tk.locator('[aria-live]')
  await expect(said).toContainText('Fitcheck')

  await projects.nth(3).click()
  await expect(projects.first()).toHaveAttribute('aria-pressed', 'false')
  await expect(said).toContainText('SkyLi Weathercast')
  await projects.nth(3).click()
  await expect(projects.nth(3)).toHaveAttribute('aria-pressed', 'false')

  await tk.getByRole('list').getByRole('button', { name: 'Supabase' }).focus()
  await expect(said).toContainText('Supabase')
  await tk.getByRole('button', { name: 'Shake them' }).click()
  await page.waitForTimeout(600)

  // no sideways scrolling, and nothing left behind on the next page
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  expect(errors).toEqual([])
})

test('the toolkit without WebGL is a plain list', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : (get as (...a: unknown[]) => unknown).call(this, type, ...rest)
    } as typeof get
  })
  const { tk, errors } = await open(page, '/de/simple')
  await expect(tk).not.toHaveAttribute('data-live', '')
  await expect(tk.getByRole('list')).toBeVisible()
  await expect(tk.getByText('TypeScript', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})
