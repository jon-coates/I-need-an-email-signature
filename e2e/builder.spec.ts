import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, path = '/build') => {
  await page.addInitScript(() => localStorage.setItem('kr:mode', 'advanced'))
  await page.goto(path)
  await expect(page.locator('[data-ready=true]')).toBeVisible()
}
const clipboard = (page: Page) =>
  page.evaluate(async () => {
    const [item] = await navigator.clipboard.read()
    const read = async (type: string) => (item.types.includes(type) ? (await item.getType(type)).text() : '')
    return { html: await read('text/html'), text: await read('text/plain') }
  })
const mail = (page: Page) => page.locator('#stage iframe').first().contentFrame()

test('fill in, copy and get instructions', async ({ page }) => {
  await open(page)
  await page.getByLabel('Name', { exact: true }).fill('Mina Okafor')
  await page.getByLabel('Mobile').fill('+61 491 570 156')
  await expect(mail(page).getByText('Mina Okafor')).toBeVisible()
  await page.getByRole('button', { name: 'Copy signature' }).click()
  await expect(page.getByRole('heading', { name: 'Signature copied' })).toBeVisible()

  const { html, text } = await clipboard(page)
  expect(html).toContain('Mina Okafor')
  expect(html).toContain('tel:+61491570156')
  // The preview shows placeholders. None of them may leave the page.
  expect(html).not.toContain('Banksia')
  expect(html).not.toContain('data-b=')
  expect(text).toContain('+61 491 570 156')

  await page.getByRole('button', { name: /^Classic Outlook/ }).click()
  await expect(page.getByRole('link', { name: /Full guide/ })).toHaveAttribute('href', '/guides/outlook-classic')
})

test('an empty signature is not copied', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Copy signature' }).click()
  await expect(page.getByText('Placeholders aren’t copied')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('the draft survives a reload, and undo works', async ({ page }) => {
  await open(page)
  const name = page.getByLabel('Name', { exact: true })
  await name.fill('Tom Reyes')
  await expect.poll(() => page.url()).toContain('name=Tom')
  await page.goto('/')
  await open(page)
  await expect(name).toHaveValue('Tom Reyes')
  await name.fill('Someone Else')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(name).toHaveValue('Tom Reyes')
})

test('opens details from a link, after a # or a ?', async ({ page }) => {
  await open(page, '/build?template=plain&name=Ada%20Lim&role=Engineer')
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ada Lim')
  await expect(mail(page).getByText('Engineer')).toBeVisible()
  // Leaves straight away: the draft must still be kept.
  await page.goto('/')
  await open(page, '/build#name=Priya%20Nair')
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Priya Nair')
  await expect(page.getByText('Undo brings back your last draft')).toBeVisible()
})

test('a hostile link can’t run code or add its own markup', async ({ page }) => {
  const dialogs: string[] = []
  page.on('dialog', (d) => (dialogs.push(d.message()), d.dismiss()))
  const evil = '"><img src=x onerror=alert(1)><script>alert(2)</script>'
  await open(
    page,
    `/build#name=${encodeURIComponent(evil)}&website=${encodeURIComponent('javascript:alert(3)')}&photo=${encodeURIComponent('javascript:alert(4)')}`,
  )
  await expect(mail(page).getByText('onerror=alert(1)').first()).toBeVisible()
  await page.getByRole('button', { name: 'Copy signature' }).click()
  await expect(page.getByRole('heading', { name: 'Signature copied' })).toBeVisible()
  const { html } = await clipboard(page)
  expect(html).not.toMatch(/<script|<img[^>]+onerror|href="javascript|src="javascript/i)
  expect(dialogs).toEqual([])
})

test('previews every app in dark mode with images off', async ({ page }) => {
  await open(page, '/build#template=side-by-side&name=Ada%20Lim')
  await page.getByRole('combobox', { name: 'Mail app' }).click()
  await page.getByRole('option', { name: 'Compare all' }).click()
  await page.getByRole('switch', { name: 'Dark mode' }).click()
  await page.getByRole('switch', { name: 'Hide images' }).click()
  await expect(page.locator('#stage iframe')).toHaveCount(7)
  await expect(page.locator('#stage iframe').nth(1).contentFrame().getByText('Ada Lim')).toBeVisible()
})

test('checks explain a bad image link', async ({ page }) => {
  await open(page)
  await page.getByRole('tab', { name: 'Images' }).click()
  await page.getByLabel('Image link').first().fill('https://drive.google.com/file/d/abc/view')
  await expect(
    page
      .locator('aside')
      .getByText(/Google Drive/)
      .first(),
  ).toBeVisible()
})

test('prepares an image and adds it from its link', async ({ page }) => {
  const png = readFileSync('public/samples/photo.png')
  await page.route('https://images.example.com/**', (r) => r.fulfill({ contentType: 'image/png', body: png }))
  await open(page, '/build#template=side-by-side&name=Ada%20Lim')
  await page.getByRole('tab', { name: 'Images' }).click()
  await page.getByRole('button', { name: 'Help me with an image' }).click()
  await page.getByLabel('Choose an image file').setInputFiles('public/samples/photo.png')
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /^Download ada-lim/ }).click()])
  expect(file.suggestedFilename()).toBe('ada-lim-photo.png')
  await page.getByRole('button', { name: 'I have the link' }).click()
  await page.getByRole('dialog').getByLabel('Image link').fill('https://images.example.com/ada.png')
  await page.getByRole('button', { name: 'Use this image' }).click()
  await page.getByRole('button', { name: 'Copy signature' }).click()
  await expect(page.getByRole('heading', { name: 'Signature copied' })).toBeVisible()
  expect((await clipboard(page)).html).toMatch(/<img[^>]+src="https:\/\/images\.example\.com\/ada\.png"[^>]*alt="Ada Lim"/)
})

test('changes a layout, and the link carries it', async ({ page, context }) => {
  await open(page, '/build#template=plain&name=Ada%20Lim&role=Engineer')
  await mail(page).getByText('Engineer').click()
  await expect(page.getByRole('tab', { name: 'Layout' })).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: 'Row', exact: true }).click()
  await expect.poll(() => page.url()).toContain('layout=')
  const other = await context.newPage()
  await open(other, page.url().replace(/^.*?\/build/, '/build'))
  await expect(other.locator('#stage iframe').first().contentFrame().getByText('Engineer')).toBeVisible()
})

test('blocks can be dragged, or moved with buttons', async ({ page }) => {
  await open(page, '/build#template=plain&name=Ada%20Lim')
  await page.getByRole('tab', { name: 'Layout' }).click()
  const blocks = page.locator('[id^="block-"]')
  const labels = async () => (await blocks.locator('button[draggable=true]').allInnerTexts()).map((t) => t.trim())
  const [first, second, ...rest] = await labels()
  await blocks
    .nth(1)
    .locator('button')
    .first()
    .dragTo(blocks.nth(0), { targetPosition: { x: 60, y: 3 } })
  await expect.poll(labels).toEqual([second, first, ...rest])
  await blocks.nth(0).getByRole('button', { name: second }).click()
  await page.getByRole('button', { name: 'Move down' }).click()
  await expect.poll(labels).toEqual([first, second, ...rest])
})

test('makes a link for each person in a team', async ({ page }) => {
  await page.goto('/teams')
  await page.getByRole('button', { name: 'Try an example' }).click()
  await expect(page.getByRole('heading', { name: '3 links' })).toBeVisible()
  const href = await page.getByRole('link', { name: /name=Tom/ }).getAttribute('href')
  await open(page, href!)
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Tom Reyes')
})

test('on a phone, edit and preview take turns', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await open(page, '/build#name=Ada%20Lim')
  await page.getByRole('button', { name: /^Preview/ }).click()
  await expect(mail(page).getByText('Ada Lim')).toBeVisible()
  await page.getByRole('button', { name: 'Back to editing' }).click()
  await expect(page.getByLabel('Name', { exact: true })).toBeVisible()
  await page.close()
})

test('reads the signature aloud, only with a voice on the device', async ({ page }) => {
  await page.addInitScript(() => {
    const said: { text: string; voice: string }[] = []
    let queue: SpeechSynthesisUtterance[] = []
    const synth = {
      getVoices: () => [
        { name: 'Online', lang: 'en-AU', localService: false, default: true },
        { name: 'Device', lang: 'en-GB', localService: true, default: false },
      ],
      speak(u: SpeechSynthesisUtterance) {
        said.push({ text: u.text, voice: u.voice!.name })
        queue.push(u)
        if (queue.length === 1) setTimeout(() => u.onstart?.({} as SpeechSynthesisEvent))
      },
      cancel: () => (queue = []),
      addEventListener() {},
      removeEventListener() {},
    }
    Object.defineProperty(window, 'speechSynthesis', { value: synth })
    Object.assign(window, {
      said,
      finish: () => queue.at(-1)?.onend?.({} as SpeechSynthesisEvent),
      SpeechSynthesisUtterance: function (this: { text: string }, text: string) {
        this.text = text
      },
    })
  })
  await open(page, '/build#template=plain&name=Ada%20Lim&mobile=%2B61491570156')
  await page.getByRole('tab', { name: 'Screen reader' }).click()
  await page.getByRole('button', { name: 'Listen' }).click()
  await expect(page.locator('[data-speaking]')).toHaveText('Ada Lim')
  expect(await page.evaluate(() => (window as unknown as { said: unknown }).said)).toEqual([
    { text: 'Ada Lim', voice: 'Device' },
    { text: '+61491570156, link', voice: 'Device' },
  ])
  await page.evaluate(() => (window as unknown as { finish: () => void }).finish())
  await expect(page.getByRole('button', { name: 'Listen' })).toBeVisible()
  await page.getByRole('button', { name: 'Listen' }).click()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.locator('[data-speaking]')).toHaveCount(0)
})
