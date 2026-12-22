import { readFileSync } from 'node:fs'
import { expect, test, type Browser } from '@playwright/test'
import { SERVER_LOG } from '../playwright.config'

const origin = 'http://localhost:3100'
const headers = { origin }

test.describe.configure({ mode: 'serial' })
test.beforeAll(async ({ request }) => {
  const off = (await request.get('/api/signatures')).status() === 404
  test.skip(off, 'Set DATABASE_URL and BETTER_AUTH_SECRET in .env.local to test accounts')
})

/** Signs in through the form, with the link the dev server prints. */
async function signIn(browser: Browser, who: string) {
  const page = await (await browser.newContext({ baseURL: origin, viewport: { width: 1440, height: 900 } })).newPage()
  const from = readFileSync(SERVER_LOG, 'utf8').length
  await page.goto('/sign-in')
  await page.getByLabel('Email').fill(`${who}-${Date.now()}@example.com`)
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click()
  await expect(page.getByText('Check your email')).toBeVisible()
  const link = () =>
    readFileSync(SERVER_LOG, 'utf8')
      .slice(from)
      .match(/http\S+magic-link\/verify\S+/)?.[0]
  await expect.poll(link).toBeTruthy()
  await page.goto(link()!)
  await expect(page.getByRole('heading', { name: 'My signatures' })).toBeVisible()
  return page
}

test('save, reopen, change, rename, copy and delete', async ({ browser }) => {
  const page = await signIn(browser, 'mina')
  await page.goto('/build#template=plain&name=Mina%20Okafor')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('Work')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Saved as Work')).toBeVisible()
  await expect.poll(() => page.url()).toContain('saved=')

  await page.getByLabel('Job title').fill('Director')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Saved' })).toBeDisabled()

  await page.goto('/account')
  await page.getByRole('link', { name: 'Work', exact: true }).click()
  await expect(page.getByLabel('Job title')).toHaveValue('Director')

  await page.goto('/account')
  await page.getByRole('button', { name: 'More for Work' }).click()
  await page.getByRole('menuitem', { name: 'Rename' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('Office')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('link', { name: 'Office', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'More for Office' }).click()
  await page.getByRole('menuitem', { name: 'Duplicate' }).click()
  await expect(page.getByRole('link', { name: 'Office copy' })).toBeVisible()
  await page.getByRole('button', { name: 'More for Office copy' }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('link', { name: 'Office copy' })).toHaveCount(0)

  // Deleting the account takes the signatures and the session with it.
  await page.getByRole('button', { name: 'Delete account' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect.poll(() => new URL(page.url()).pathname).toBe('/')
  expect((await page.request.get('/api/signatures')).status()).toBe(401)
})

test('a layout can be saved without details', async ({ browser }) => {
  const page = await signIn(browser, 'tom')
  await page.goto('/build#template=plain&name=Tom%20Reyes&mobile=%2B61491570157')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('Team layout')
  await page.getByRole('switch').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('without your details')).toBeVisible()
  const body = await (await page.request.get('/api/signatures')).text()
  expect(body).toContain('Team layout')
  expect(body).not.toContain('Reyes')
  expect(body).not.toContain('491570157')
})

test('the API keeps people apart and refuses bad requests', async ({ browser, request }) => {
  const a = await signIn(browser, 'ada')
  const b = await signIn(browser, 'ben')
  await a.goto('/build#template=plain&name=Ada%20Lim')
  await expect(a.locator('[data-ready=true]')).toBeVisible()
  await expect.poll(() => a.evaluate(() => localStorage.getItem('kr:draft'))).toContain('Ada Lim')
  const design = JSON.parse((await a.evaluate(() => localStorage.getItem('kr:draft')))!)

  const made = await a.request.post('/api/signatures', { headers, data: { name: 'Ada', design } })
  expect(made.status()).toBe(201)
  const { signature } = await made.json()
  const url = `/api/signatures/${signature.id}`

  expect((await request.get(url)).status()).toBe(401)
  expect((await b.request.get(url)).status()).toBe(404)
  expect((await b.request.put(url, { headers, data: { name: 'Mine now' } })).status()).toBe(404)
  expect((await b.request.delete(url, { headers })).status()).toBe(404)
  expect((await (await b.request.get('/api/signatures')).json()).signatures).toEqual([])
  expect((await (await a.request.get(url)).json()).signature.name).toBe('Ada')

  expect((await a.request.delete(url, { headers: { origin: 'https://evil.example' } })).status()).toBe(403)
  expect((await a.request.delete(url)).status()).toBe(403)
  expect((await a.request.get('/api/signatures/1%20or%201=1')).status()).toBe(404)
  expect((await a.request.post('/api/signatures', { headers, data: { name: '', design } })).status()).toBe(400)
  expect((await a.request.post('/api/signatures', { headers, data: { name: 'x', design: { v: 1 } } })).status()).toBe(400)
  expect((await a.request.post('/api/signatures', { headers, data: { name: 'x'.repeat(120_000), design } })).status()).toBe(413)

  // 49 more fit, even when they all arrive at once.
  const many = await Promise.all(
    Array.from({ length: 55 }, (_, i) => a.request.post('/api/signatures', { headers, data: { name: `Copy ${i}`, design } })),
  )
  expect(many.filter((r) => r.status() === 201)).toHaveLength(49)
  expect(many.filter((r) => r.status() === 409)).toHaveLength(6)
})
