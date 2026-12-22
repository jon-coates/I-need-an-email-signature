import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'

// A new visitor, with Google’s script replaced by an empty one.
const test = base.extend<{ requests: string[] }>({
  storageState: { cookies: [], origins: [] },
  requests: async ({ page }, use) => {
    const requests: string[] = []
    page.on('request', (r) => {
      if (!/^(http:\/\/localhost|data:|blob:|about:)/.test(r.url())) requests.push(r.url())
    })
    await page.route(/googletagmanager\.com/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' }))
    await use(requests)
  },
})
const banner = (page: Page) => page.getByRole('region', { name: 'Can we use analytics cookies?' })
const events = (page: Page) =>
  page.evaluate(() => ((window as { dataLayer?: { event?: string }[] }).dataLayer ?? []).filter((e) => e.event) as Record<string, string>[])
/** Empty while the page is reloading. */
const names = (page: Page) =>
  events(page).then(
    (all) => all.map((e) => e.event),
    () => [],
  )

test('nothing loads before an answer, or after declining', async ({ page, requests }) => {
  await page.goto('/')
  await expect(banner(page)).toBeVisible()
  await page.waitForTimeout(600)
  expect(requests).toEqual([])
  await banner(page).getByRole('button', { name: 'Decline' }).click()
  await expect(banner(page)).toHaveCount(0)
  await page.goto('/templates')
  await page.waitForTimeout(600)
  await expect(banner(page)).toHaveCount(0)
  expect(requests).toEqual([])
})

test('accepting counts pages and copies without any details', async ({ page, requests }) => {
  await page.goto('/')
  await banner(page).getByRole('button', { name: 'Accept' }).click()
  await expect.poll(() => names(page)).toEqual(['gtm.js', 'site_ready', 'site_page', 'clarity_ok'])
  expect(requests).toEqual(['https://www.googletagmanager.com/gtm.js?id=GTM-TEST'])

  // What Google’s own events fall back on.
  const settings = await page.evaluate(() => JSON.stringify(window.dataLayer))
  expect(settings).toContain('"send_page_view":false')
  expect(settings).toMatch(/"page_location":"http:\/\/localhost:3100\/"/)

  // Clarity is running, so the builder has to open as a new document without it.
  await page.getByRole('link', { name: 'Build yours' }).first().click()
  await expect(page.locator('[data-ready=true]')).toBeVisible()
  await expect.poll(() => names(page)).toEqual(['gtm.js', 'site_ready', 'site_page'])
  expect(await page.evaluate(() => 'clarity' in window)).toBe(false)

  await page.goto('/build#template=plain&name=Ada%20Lim&mobile=0491570156')
  await page.reload()
  await expect(page.locator('[data-ready=true]')).toBeVisible()
  await expect.poll(() => names(page)).toContain('site_page')
  await page.getByRole('button', { name: /^Next/ }).filter({ visible: true }).click()
  await page.getByRole('button', { name: /^Copy (signature|it anyway)/ }).click()
  await expect.poll(() => names(page)).toContain('signature_copied')
  const sent = await events(page)
  expect(sent.at(-1)).toMatchObject({ template: 'plain', clean_url: expect.stringMatching(/\/build$/) })
  expect(JSON.stringify(sent)).not.toMatch(/Ada|0491|570156/)
})

test('Clarity never starts in a tab that came from the builder', async ({ page, requests }) => {
  await page.goto('/build#name=Ada%20Lim')
  await expect(page.locator('[data-ready=true]')).toBeVisible()
  await expect(banner(page)).toHaveCount(0)
  // The builder updates its address shortly after opening, which would interrupt the click.
  await expect(page).toHaveURL(/template=/)
  await page.getByRole('link', { name: /home page/ }).click()
  await banner(page).getByRole('button', { name: 'Accept' }).click()
  await expect.poll(() => names(page)).toEqual(['gtm.js', 'site_ready', 'site_page'])
  await page.goBack()
  await expect(page.locator('[data-ready=true]')).toBeVisible()
  await expect.poll(async () => (await names(page)).length).toBe(4)
  expect(await page.evaluate(() => 'clarity' in window)).toBe(false)
  expect(await page.evaluate(() => JSON.stringify(window.dataLayer))).not.toContain('Ada')
  expect(requests.length).toBe(1)
})

test('the answer can be changed, which removes the cookies', async ({ page, context }) => {
  await page.goto('/privacy')
  await banner(page).getByRole('button', { name: 'Accept' }).click()
  await expect.poll(() => names(page)).toContain('site_page')
  await context.addCookies(['_ga', '_ga_TEST', '_clck', 'other'].map((name) => ({ name, value: '1', url: page.url() })))
  await page.getByRole('contentinfo').getByRole('button', { name: 'Cookie settings' }).click()
  await expect(banner(page)).toBeFocused()
  await banner(page).getByRole('button', { name: 'Decline' }).click()
  await expect.poll(async () => (await context.cookies()).map((c) => c.name)).toEqual(['other'])
  await expect.poll(() => page.evaluate(() => 'dataLayer' in window)).toBe(false)
})

test('the banner is accessible and fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/')
  await expect(banner(page)).toBeVisible()
  expect((await new AxeBuilder({ page }).include('section[aria-labelledby=cookies-title]').analyze()).violations).toEqual([])
  const box = (await banner(page).boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(360)
})
