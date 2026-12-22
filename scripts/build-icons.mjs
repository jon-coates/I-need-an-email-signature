/**
 * Builds the PNGs in public/icons and public/samples.
 *
 * Email needs PNG files at fixed addresses. The addresses end up in signatures
 * that people keep for years, so never rename or move a file that has shipped.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import * as fa from '@fortawesome/free-brands-svg-icons'
import sharp from 'sharp'

const root = path.join(import.meta.dirname, '..', 'public')
const SIZE = 64 // Twice the largest size a signature shows them at.

const PLATFORMS = {
  linkedin: [fa.faLinkedinIn, '#0a66c2'],
  instagram: [fa.faInstagram, '#d62976'],
  facebook: [fa.faFacebookF, '#0866ff'],
  x: [fa.faXTwitter, '#111111'],
  youtube: [fa.faYoutube, '#e00000'],
  tiktok: [fa.faTiktok, '#111111'],
  github: [fa.faGithub, '#24292f'],
  threads: [fa.faThreads, '#111111'],
  bluesky: [fa.faBluesky, '#0a7aff'],
  mastodon: [fa.faMastodon, '#6364ff'],
  whatsapp: [fa.faWhatsapp, '#128c4a'],
  behance: [fa.faBehance, '#0057ff'],
  dribbble: [fa.faDribbble, '#d1366e'],
  medium: [fa.faMediumM, '#111111'],
  pinterest: [fa.faPinterestP, '#bd081c'],
  vimeo: [fa.faVimeoV, '#0f7ea3'],
}

/** A white glyph on its own disc, so it reads on light and dark backgrounds. */
function badge([w, h, , , d], fill) {
  const box = SIZE * 0.54
  const scale = box / Math.max(w, h)
  const x = (SIZE - w * scale) / 2
  const y = (SIZE - h * scale) / 2
  const paths = [d]
    .flat()
    .map((p) => `<path d="${p}"/>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><circle cx="32" cy="32" r="32" fill="${fill}"/><g fill="#fff" transform="translate(${x} ${y}) scale(${scale})">${paths}</g></svg>`
}

const png = (svg) => sharp(Buffer.from(svg), { density: 144 })

for (const style of ['brand', 'dark', 'grey']) {
  const dir = path.join(root, 'icons', style)
  await mkdir(dir, { recursive: true })
  await Promise.all(
    Object.entries(PLATFORMS).map(async ([name, [icon, colour]]) => {
      const fill = style === 'brand' ? colour : style === 'dark' ? '#3a3d42' : '#767b84'
      const out = await png(badge(icon.icon, fill)).resize(SIZE, SIZE).png({ palette: true, compressionLevel: 9 }).toBuffer()
      await writeFile(path.join(dir, `${name}.png`), out)
    }),
  )
}

const samples = path.join(root, 'samples')
await mkdir(samples, { recursive: true })

const photo = `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" viewBox="0 0 192 192">
<defs><clipPath id="c"><circle cx="96" cy="96" r="96"/></clipPath></defs><g clip-path="url(#c)">
<rect width="192" height="192" fill="#ffd34d"/><circle cx="150" cy="44" r="40" fill="#ffe38c"/>
<path d="M50 84c-6-40 18-62 48-62 32 0 54 24 48 64 8 18 4 40-6 52H56C44 124 42 102 50 84Z" fill="#2b1a17"/>
<path d="M22 200c4-36 30-50 58-52h34c28 2 52 18 56 52Z" fill="#1f3fbf"/>
<path d="M78 118h40v28c0 12-9 20-20 20s-20-8-20-20Z" fill="#7a4532"/>
<path d="M62 84c0-26 14-40 36-40s36 14 36 40c0 30-16 50-36 50S62 114 62 84Z" fill="#8f5440"/>
<path d="M62 86c-2-30 14-46 38-46 22 0 38 14 34 46-6-16-14-24-26-28-10 8-30 12-46 28Z" fill="#2b1a17"/>
<circle cx="84" cy="90" r="3.6" fill="#1d1110"/><circle cx="113" cy="90" r="3.6" fill="#1d1110"/>
<path d="M85 110c8 8 20 8 27 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
<path d="M76 80c4-4 10-4 14-1M106 79c4-3 10-3 14 1" fill="none" stroke="#2b1a17" stroke-width="3.4" stroke-linecap="round"/>
</g></svg>`

const petals = Array.from(
  { length: 9 },
  (_, i) => `<rect x="67" y="${34 + (i % 2) * 6}" width="10" height="42" rx="5" transform="rotate(${-72 + i * 18} 72 104)"/>`,
).join('')
const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="144" viewBox="0 0 480 144">
<g fill="#0b6b53">${petals}<circle cx="72" cy="104" r="14"/></g>
<g fill="#0b6b53" font-family="DejaVu Sans, sans-serif" font-weight="700"><text x="160" y="76" font-size="52" letter-spacing="-1.5">Banksia</text><text x="162" y="118" font-size="32" font-weight="400" letter-spacing="7">STUDIO</text></g></svg>`

const banner = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="250" viewBox="0 0 1000 250">
<rect width="1000" height="250" fill="#00677f"/><circle cx="860" cy="250" r="170" fill="#ffd34d"/><circle cx="860" cy="250" r="110" fill="#ff8a5c"/>
<g fill="#fff" font-family="DejaVu Sans, sans-serif"><text x="56" y="118" font-size="64" font-weight="700" letter-spacing="-2">Open studio</text><text x="58" y="176" font-size="36">14 March. Reserve a spot</text></g></svg>`

/** The mistake the home page demonstrates: a whole signature drawn as one picture. */
const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="330" viewBox="0 0 1200 330">
<g transform="translate(10 80) scale(1.05)" fill="#14382c">${petals}<circle cx="72" cy="104" r="14"/></g>
<rect x="196" y="24" width="4" height="282" fill="#14382c"/>
<g font-family="DejaVu Sans, sans-serif" fill="#1c1d20"><text x="236" y="84" font-size="52" font-weight="700" letter-spacing="-1">Mina Okafor</text><text x="238" y="132" font-size="29">Project lead, Banksia Studio</text>
<text x="238" y="200" font-size="27">M  +61 491 570 156</text><text x="238" y="244" font-size="27">E  mina@example.com</text><text x="238" y="288" font-size="27">W  example.com</text></g></svg>`

await Promise.all([
  png(picture).resize(1200, 330).png({ palette: true }).toFile(path.join(samples, 'picture.png')),
  png(photo).resize(192, 192).png({ palette: true }).toFile(path.join(samples, 'photo.png')),
  png(logo).resize(480, 144).png({ palette: true }).toFile(path.join(samples, 'logo.png')),
  png(banner).resize(1000, 250).png({ palette: true }).toFile(path.join(samples, 'banner.png')),
])
