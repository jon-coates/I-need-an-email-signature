import { expect, test } from '@playwright/test'

const PARTS = 4

for (let part = 0; part < PARTS; part++)
  test(`every page in the sitemap works, wide and narrow (${part + 1} of ${PARTS})`, async ({ page, request }) => {
    const xml = await (await request.get('/sitemap.xml')).text()
    const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
    expect(paths.length).toBeGreaterThan(20)
    const errors: string[] = []
    page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} ${m.text()}`))
    page.on('pageerror', (e) => errors.push(`${page.url()} ${e.message}`))
    for (const path of paths.filter((_, i) => i % PARTS === part)) {
      const res = await page.goto(path)
      expect(res?.status(), path).toBe(200)
      await expect(page.locator('h1'), path).toHaveCount(1)
      for (const width of [1440, 360]) {
        await page.setViewportSize({ width, height: 800 })
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect.soft(over, `${path} at ${width}`).toBeLessThanOrEqual(0)
      }
      const links = await page
        .locator('main a[href^="/"]')
        .evaluateAll((a) => [...new Set(a.map((x) => x.getAttribute('href')!.split('#')[0]))])
      const answers = await Promise.all(links.map(async (href) => [href, (await request.get(href)).status()] as const))
      for (const [href, status] of answers) expect.soft(status, `${path} links to ${href}`).toBe(200)
    }
    expect(errors).toEqual([])
  })

test('a missing page says so', async ({ page }) => {
  expect((await page.goto('/guides/pigeon-post'))?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'This page isn’t here' })).toBeVisible()
})
