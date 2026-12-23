import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** Signature previews are left out: a person's own colours are the checks panel's job. */
async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).exclude('iframe').analyze()
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? ''}`))
}

for (const path of [
  '/',
  '/templates',
  '/teams',
  '/guides/gmail',
  '/learn/dark-mode',
  '/learn/fonts',
  '/learn/contact-details-in-images',
  '/learn/why-tables',
  '/privacy',
  '/sign-in',
])
  test(`${path} has no accessibility errors axe can find`, async ({ page }) => {
    await page.goto(path)
    expect(await audit(page)).toEqual([])
  })

for (const tab of ['Details', 'Images', 'Design', 'Layout'])
  test(`the builder’s ${tab} tab has no accessibility errors axe can find`, async ({ page }) => {
    await page.goto('/build?mode=advanced#name=Ada%20Lim&mobile=0491570156&photo=http%3A%2F%2Fexample.com%2Fa.png')
    await expect(page.locator('[data-ready=true]')).toBeVisible()
    await page.getByRole('tab', { name: tab }).click()
    expect(await audit(page)).toEqual([])
  })

test('the dialogs have no accessibility errors axe can find', async ({ page }) => {
  await page.goto('/build?mode=advanced#name=Ada%20Lim')
  await expect(page.locator('[data-ready=true]')).toBeVisible()
  await page.getByRole('button', { name: 'Copy signature' }).click()
  await page.getByRole('button', { name: /^Gmail On a/ }).click()
  await page.waitForTimeout(300)
  expect(await audit(page)).toEqual([])
  await page.keyboard.press('Escape')
  await page.getByRole('tab', { name: 'Images' }).click()
  await page.getByRole('button', { name: 'Help me with an image' }).click()
  await page.getByLabel('Choose an image file').setInputFiles('public/samples/photo.png')
  await expect(page.getByRole('button', { name: /^Download/ })).toBeVisible()
  await page.waitForTimeout(300)
  expect(await audit(page)).toEqual([])
})

test('the simple builder has no accessibility errors axe can find', async ({ page }) => {
  await page.goto('/build')
  await expect(page.locator('[data-ready=true]')).toBeVisible()
  expect(await audit(page)).toEqual([])
  await page.getByRole('button', { name: 'Use a template' }).click()
  expect(await audit(page)).toEqual([])
  await page.getByRole('button', { name: /^Next/ }).click()
  await page.getByLabel('Name', { exact: true }).fill('Ada Lim')
  await page.getByLabel('Mobile').fill('0491 570 156')
  await page.getByLabel('Website').fill('not a site')
  expect(await audit(page)).toEqual([])
  await page.getByRole('button', { name: /^Next/ }).click()
  expect(await audit(page)).toEqual([])
})
