import { isDarkOnClear } from './sig/image-url'

/** Prepares an image for email in the browser. Files never leave the computer. */

export interface Crop {
  /** 1 fits the image to the frame. */
  zoom: number
  /** Offset from centre, from -1 to 1 of the room there is to move. */
  x: number
  y: number
}
export interface Recipe {
  /** Display width in the signature. The file is made twice this. */
  width: number
  shape: 'whole' | 'square' | 'circle'
  backing: 'none' | 'white'
  crop: Crop
}
export interface Prepared {
  blob: Blob
  type: 'image/png' | 'image/jpeg'
  w: number
  h: number
}

export const ACCEPT = 'image/png,image/jpeg,image/webp,image/svg+xml,image/avif,image/gif'
const MAX_FILE = 30_000_000

export async function openImage(file: File): Promise<HTMLImageElement> {
  if (!ACCEPT.split(',').includes(file.type)) throw new Error('Choose a PNG, JPG, WebP or SVG file.')
  if (file.size > MAX_FILE) throw new Error('That file is over 30 MB. Choose a smaller one.')
  const img = new Image()
  img.src = URL.createObjectURL(file)
  try {
    await img.decode()
  } catch {
    URL.revokeObjectURL(img.src)
    throw new Error('That file wouldn’t open. Try saving it as a PNG or JPG first.')
  }
  if (!img.naturalWidth) throw new Error('That SVG has no size set. Export it as a PNG first.')
  return img
}

export function draw(img: HTMLImageElement, r: Recipe): HTMLCanvasElement {
  const natural = { w: img.naturalWidth, h: img.naturalHeight }
  const canvas = document.createElement('canvas')
  const whole = r.shape === 'whole'
  // Never enlarge: a small file stretched to twice the size is only heavier.
  const side = whole ? natural.w : Math.min(natural.w, natural.h) / r.crop.zoom
  canvas.width = Math.max(1, Math.round(Math.min(r.width * 2, side)))
  canvas.height = whole ? Math.max(1, Math.round((canvas.width * natural.h) / natural.w)) : canvas.width
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  if (r.shape === 'circle') {
    ctx.beginPath()
    ctx.arc(canvas.width / 2, canvas.height / 2, canvas.width / 2, 0, Math.PI * 2)
    ctx.clip()
  }
  if (r.backing === 'white') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  if (whole) ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  else {
    const sx = ((natural.w - side) / 2) * (1 + r.crop.x)
    const sy = ((natural.h - side) / 2) * (1 + r.crop.y)
    ctx.drawImage(img, sx, sy, side, side, 0, 0, canvas.width, canvas.height)
  }
  return canvas
}

function hasClear(pixels: Uint8ClampedArray) {
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 250) return true
  return false
}

export async function prepare(img: HTMLImageElement, r: Recipe): Promise<Prepared & { dark: boolean }> {
  const canvas = draw(img, r)
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
  const blob = (type: Prepared['type']) =>
    new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('The image couldn’t be saved.'))), type, 0.88),
    )
  const png = await blob('image/png')
  let best: Pick<Prepared, 'blob' | 'type'> = { blob: png, type: 'image/png' }
  // JPG can't hold see-through areas, so it's only an option for solid images.
  if (!hasClear(data)) {
    const jpg = await blob('image/jpeg')
    if (jpg.size < png.size * 0.8) best = { blob: jpg, type: 'image/jpeg' }
  }
  return {
    ...best,
    w: canvas.width,
    h: canvas.height,
    dark: r.shape !== 'circle' && isDarkOnClear(data),
  }
}

export const slug = (s: string) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)

export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
