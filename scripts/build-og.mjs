// Draws the picture shown when someone shares a link to the site.
// Run the site first (npm run dev), then: node scripts/build-og.mjs
import { readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'
const font = readFileSync('node_modules/@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2').toString(
  'base64',
)
const mark = readFileSync('src/app/icon.svg', 'utf8')

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
await page.goto(site)
await page.waitForTimeout(1500)
const card = page.locator('iframe').first().locator('xpath=ancestor::*[contains(@class,"rounded")][1]')
const shot = (await card.screenshot()).toString('base64')

await page.setViewportSize({ width: 1200, height: 630 })
await page.setContent(`<style>
@font-face{font-family:F;src:url(data:font/woff2;base64,${font});font-weight:400 700}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#ffd84d;color:#16181d;font-family:F;display:grid;grid-template-columns:520px 1fr;gap:56px;padding:72px 0 72px 72px;overflow:hidden}
.l{display:flex;flex-direction:column;justify-content:space-between}
.b{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:650;letter-spacing:-.02em}
.b svg{width:72px;height:72px}.b rect{fill:#fff}
h1{font-size:84px;line-height:1.02;font-weight:650;letter-spacing:-.035em}
p{font-size:26px;line-height:1.35;text-wrap:balance}
img{width:640px;align-self:center;border-radius:20px;box-shadow:0 30px 60px -20px #16181d55}
</style><div class="l"><div class="b">${mark}</div><h1>I need an email signature</h1><p>Make one that still looks good after you hit send.<br>Free and open source.</p></div><img src="data:image/png;base64,${shot}">`)
await page.evaluate(() => document.fonts.ready)
await page.screenshot({ path: 'src/app/opengraph-image.png', scale: 'css' })
await browser.close()
