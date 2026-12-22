/** Builds the sample pictures in public/samples. */
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = path.join(import.meta.dirname, '..', 'public')

const png = (svg) => sharp(Buffer.from(svg), { density: 144 })

const samples = path.join(root, 'samples')
await mkdir(samples, { recursive: true })

// Photo by Christina @ wocintechchat.com on Unsplash: https://unsplash.com/photos/kXmKqYOGA4Y
const portrait = path.join(import.meta.dirname, 'assets', 'portrait.jpg')
const circle = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192"><circle cx="96" cy="96" r="96"/></svg>')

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
  sharp(portrait)
    .resize(192, 192)
    .composite([{ input: circle, blend: 'dest-in' }])
    .png({ palette: true, colours: 256, dither: 1, compressionLevel: 9 })
    .toFile(path.join(samples, 'photo.png')),
  png(logo).resize(480, 144).png({ palette: true }).toFile(path.join(samples, 'logo.png')),
  png(banner).resize(1000, 250).png({ palette: true }).toFile(path.join(samples, 'banner.png')),
])
