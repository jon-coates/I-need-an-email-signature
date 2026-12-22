/** What a link to an image says about whether other people will see it. */

export interface UrlVerdict {
  ok: boolean
  problem: string
  why: string
}

const fine: UrlVerdict = { ok: true, problem: '', why: '' }
const bad = (problem: string, why: string): UrlVerdict => ({
  ok: false,
  problem,
  why,
})

const HOSTS: { match: RegExp; name: string; why: string }[] = [
  {
    match: /(^|\.)(drive|docs)\.google\.com$/,
    name: 'Google Drive',
    why: 'A Drive link opens a viewer page, and Google changed how Drive files can be embedded in 2024. Direct links have been unreliable since.',
  },
  {
    match: /(^|\.)(dropbox\.com|1drv\.ms|onedrive\.live\.com|sharepoint\.com|box\.com|icloud\.com)$/,
    name: 'a file sharing service',
    why: 'These links open a page around the file, or need a sign-in, so there is no image for a mail app to show.',
  },
  {
    match: /(^|\.)(fbcdn\.net|cdninstagram\.com|licdn\.com)$/,
    name: 'a social network',
    why: 'Social networks sign their image links, and the links expire. Yours would work today and break in a few weeks.',
  },
  {
    match: /(^|\.)(slack-files\.com|files\.slack\.com|discordapp\.(com|net)|discord\.com)$/,
    name: 'a chat app',
    why: 'Files in chat apps are either private or on links that expire.',
  },
  {
    match: /^(mail\.google\.com|outlook\.(office|live)\.com|.*\.googleusercontent\.com)$/,
    name: 'your mail account',
    why: 'An image copied out of an email or a Google account can stop loading for everyone else without warning.',
  },
]

export function assessImageUrl(value: string): UrlVerdict {
  const src = value.trim()
  if (!src) return fine
  if (src.startsWith('/') && !src.startsWith('//')) return fine
  if (/^data:/i.test(src))
    return bad(
      'This image is embedded in the code, not linked.',
      'Gmail strips embedded images, and one photo can use up its whole 10,000 character limit.',
    )
  if (/^(blob:|file:|[a-z]:\\)/i.test(src))
    return bad('This image is only on your computer.', 'Other people’s mail apps can’t reach your files. Put it on the web first.')
  let url: URL
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(src) ? src : `https://${src}`)
  } catch {
    return bad('This isn’t a web address.', 'An image link starts with https:// and usually ends in .png or .jpg.')
  }
  if (url.protocol === 'http:')
    return bad('This link isn’t secure.', 'Mail apps and webmail often refuse to load http images. Use the https version of the same link.')
  if (url.protocol !== 'https:') return bad('This isn’t a web address.', 'An image link starts with https://.')
  if (/^(localhost|127\.|10\.|192\.168\.|\[::1\])/.test(url.hostname) || url.hostname.endsWith('.local'))
    return bad('This image is on a private network.', 'Only people on the same network can load it.')
  const host = HOSTS.find((h) => h.match.test(url.hostname))
  if (host) return bad(`This image is on ${host.name}.`, host.why)
  if (/\.svgz?$/i.test(url.pathname))
    return bad('This is an SVG.', 'Support for SVG in email changes from app to app. Export a PNG at twice the size you’ll show it.')
  if (/\.(webp|avif|heic)$/i.test(url.pathname))
    return bad(
      'Some mail apps can’t show this file type.',
      'Classic Outlook doesn’t display WebP, and newer formats fare worse. Use PNG or JPG.',
    )
  if (/\.(html?|php|aspx)$/i.test(url.pathname))
    return bad('This links to a page, not an image.', 'Right-click the image on that page and choose Copy image address.')
  return fine
}

export type Probe =
  | { state: 'loading' }
  | { state: 'failed' }
  | {
      state: 'loaded'
      w: number
      h: number
      bytes: number | null
      dark?: boolean
    }

/**
 * Whether an image is mostly dark marks on a see-through background. Those
 * vanish in dark mode, because apps recolour the page but not the image.
 */
export function isDarkOnClear(pixels: Uint8ClampedArray): boolean {
  let clear = 0
  let solid = 0
  let dark = 0
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 40) clear += 1
    else if (pixels[i + 3] > 200) {
      solid += 1
      if (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2] < 90) dark += 1
    }
  }
  const total = pixels.length / 4
  return clear / total > 0.15 && solid > 0 && dark / solid > 0.6
}

/** Undefined when the image's host doesn't let other sites read its pixels. */
async function readDarkness(src: string): Promise<boolean | undefined> {
  try {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.referrerPolicy = 'no-referrer'
    img.src = src
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 96
    canvas.height = Math.max(1, Math.round((96 * img.naturalHeight) / img.naturalWidth))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return undefined
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return isDarkOnClear(ctx.getImageData(0, 0, canvas.width, canvas.height).data)
  } catch {
    return undefined
  }
}

/**
 * Loads an image from the person's own browser. Nothing goes through our
 * server, and the file size is only known when the host allows it to be read.
 */
export function probeImage(src: string): Promise<Probe> {
  return new Promise((resolve) => {
    const img = new Image()
    const timer = setTimeout(() => resolve({ state: 'failed' }), 12_000)
    img.referrerPolicy = 'no-referrer'
    img.onerror = () => {
      clearTimeout(timer)
      resolve({ state: 'failed' })
    }
    img.onload = async () => {
      clearTimeout(timer)
      let bytes: number | null = null
      try {
        const res = await fetch(src, {
          method: 'HEAD',
          referrerPolicy: 'no-referrer',
          signal: AbortSignal.timeout(4000),
        })
        bytes = Number(res.headers.get('content-length')) || null
      } catch {
        bytes = null
      }
      resolve({
        state: 'loaded',
        w: img.naturalWidth,
        h: img.naturalHeight,
        bytes,
        dark: await readDarkness(src),
      })
    }
    img.src = src
  })
}
