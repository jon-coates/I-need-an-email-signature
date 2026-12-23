import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, path = '/build?mode=simple') => {
  await page.goto(path)
  await expect(page.locator('[data-ready=true]')).toBeVisible()
}
const mail = (page: Page) => page.locator('#stage iframe').first().contentFrame()
const next = (page: Page) => page.getByRole('button', { name: /^Next/ }).filter({ visible: true }).click()
const copiedHtml = (page: Page) =>
  page.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    return (await item.getType('text/html')).text()
  })

for (const [name, viewport] of [
  ['a computer', { width: 1280, height: 800 }],
  ['a phone', { width: 390, height: 844 }],
] as const)
  test(`pick a template, add details and copy, on ${name}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await open(page)
    await expect(page.getByRole('tab', { name: 'Layout' })).toHaveCount(0)
    await page.getByRole('button', { name: /^Plain/ }).click()
    await page.getByRole('button', { name: 'Green', exact: true }).click()
    await next(page)
    await page.getByLabel('Name', { exact: true }).fill('Ada Lim')
    await page.getByLabel('Mobile').fill('0491 570 156')
    await next(page)
    await expect(page.getByText('It’s ready to use.')).toBeVisible()
    await page.getByRole('button', { name: 'Rewrite it' }).click()
    await page.getByRole('button', { name: 'Copy signature' }).click()
    await expect(page.getByRole('heading', { name: 'Signature copied' })).toBeVisible()
    const html = await copiedHtml(page)
    expect(html).toContain('tel:+61491570156')
    expect(html).not.toContain('Banksia')
  })

test('only asks for what the template uses, and keeps the rest', async ({ page }) => {
  await open(page, '/build#template=book-me&name=Ada%20Lim&website=example.com')
  await expect(page.getByRole('heading', { name: 'Add your details' })).toBeVisible()
  await expect(page.getByLabel('Booking link')).toBeVisible()
  await expect(page.getByLabel('Website')).toHaveCount(0)
  await page.getByRole('button', { name: 'Template', exact: true }).click()
  await page.getByRole('button', { name: /^Plain/ }).click()
  await next(page)
  await expect(page.getByLabel('Website')).toHaveValue('example.com')
})

test('with nothing filled in, there is nothing to copy', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Copy', exact: true }).click()
  await expect(page.getByText('There’s nothing to copy yet')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Copy signature' })).toHaveCount(0)
})

test('the last step shows only what will be copied', async ({ page }) => {
  await open(page, '/build#template=side-by-side&name=Ada%20Lim')
  await expect(mail(page).getByText('Banksia Studio')).toBeVisible()
  await next(page)
  await expect(mail(page).getByText('Ada Lim')).toBeVisible()
  await expect(mail(page).getByText('Banksia Studio')).toHaveCount(0)
})

test('a problem is explained and leads to the right field', async ({ page }) => {
  await open(page, '/build#template=side-by-side&name=Ada%20Lim&photo=https%3A%2F%2Fdrive.google.com%2Ffile%2Fd%2Fabc%2Fview')
  await next(page)
  await expect(page.getByText(/to fix first/)).toBeVisible()
  await page.getByRole('button', { name: 'Take me there' }).first().click()
  await expect(page.getByRole('heading', { name: 'Photo of you' })).toBeVisible()
})

test('a photo can be left out', async ({ page }) => {
  await open(page, '/build#template=side-by-side&name=Ada%20Lim')
  await expect(mail(page).locator('img[src*="photo"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'I don’t want a photo' }).click()
  await expect(mail(page).locator('img[src*="photo"]')).toHaveCount(0)
})

test('clicking the preview goes to that field', async ({ page }) => {
  await open(page)
  await mail(page).getByText('mina@example.com').click()
  await expect(page.getByRole('heading', { name: 'Add your details' })).toBeVisible()
})

test('advanced keeps the signature, and is remembered', async ({ page }) => {
  await open(page, '/build#template=plain&name=Ada%20Lim')
  await page.getByRole('button', { name: 'Advanced editor' }).click()
  await expect(page.getByRole('tab', { name: 'Layout' })).toBeVisible()
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ada Lim')
  await page.goto('/')
  await open(page, '/build')
  await expect(page.getByRole('tab', { name: 'Layout' })).toBeVisible()
  await page.getByRole('button', { name: 'Simple editor' }).click()
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ada Lim')
})

test('extras stay hidden until they are filled in, and move between templates', async ({ page }) => {
  await open(page, '/build#template=one-line&name=Ada%20Lim')
  await expect(mail(page).getByText('Book a time with me')).toHaveCount(0)
  await page.getByRole('button', { name: 'Booking button' }).click()
  await page.getByLabel('Booking link').fill('example.com/book')
  await expect(mail(page).getByText('Book a time with me')).toBeVisible()
  await page.getByRole('button', { name: 'Template', exact: true }).click()
  await page.getByRole('button', { name: /^Letterhead/ }).click()
  await expect(mail(page).getByText('Book a time with me')).toBeVisible()
})

test('a brand colour can be pasted in', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: /^Side by side/ }).click()
  const field = page.getByLabel('Or use your own', { exact: true })
  await field.fill('blurple')
  await expect(page.getByText('Use a code like #1f3fbf')).toBeVisible()
  await field.fill('0, 103, 127')
  await field.blur()
  await expect(field).toHaveValue('#00677f')
  await expect(page.getByRole('button', { name: 'Teal', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await field.fill('#fc0')
  await field.blur()
  await expect(field).toHaveValue('#ffcc00')
  await expect(page.getByText('Too pale for text')).toBeVisible()
  await field.fill('#7a1fa2')
  await expect.poll(() => mail(page).locator('body').innerHTML()).toContain('#7a1fa2')
})

test('arriving with nothing asks how to make it, and a refresh asks again', async ({ page }) => {
  await open(page, '/build')
  await expect(page.getByRole('heading', { name: 'How do you want to make it?' })).toBeVisible()
  await page.waitForTimeout(600)
  await page.reload()
  await page.getByRole('button', { name: 'Use a template' }).click()
  await expect(page.getByRole('heading', { name: 'Pick a colour and template' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Email signature builder' })).toBeFocused()
  await page.getByRole('button', { name: 'Share and more' }).click()
  await page.getByRole('menuitem', { name: 'Start again' }).click()
  await page.getByRole('button', { name: 'Use the advanced editor' }).click()
  await expect(page.getByRole('tab', { name: 'Layout' })).toBeVisible()
})

test('a link with a design skips the question', async ({ page }) => {
  await open(page, '/build#template=plain')
  await expect(page.getByRole('heading', { name: 'How do you want to make it?' })).toHaveCount(0)
})

test('a chosen colour stays when the template changes', async ({ page }) => {
  await open(page)
  // Blue is also what this template starts with.
  await page.getByRole('button', { name: 'Blue', exact: true }).click()
  await page.getByRole('button', { name: /^Letterhead/ }).click()
  await expect(page.getByRole('button', { name: 'Blue', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('an example is shown at full strength until they type', async ({ page }) => {
  await open(page)
  const html = () => mail(page).locator('body').innerHTML()
  await expect.poll(html).toContain('Mina Okafor')
  expect(await html()).not.toMatch(/opacity: ?0?\.4/)
  await next(page)
  await page.getByLabel('Name', { exact: true }).fill('Ada Lim')
  await expect.poll(html).toMatch(/opacity: ?0?\.4/)
})
