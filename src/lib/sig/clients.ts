import { GHOST } from './render'

/**
 * Approximates what different mail apps do to a signature. These are rules
 * applied to the HTML, based on published support data (caniemail.com), not
 * screenshots of the real apps. Every screen that shows them says so.
 */

export type ClientId = 'gmail' | 'gmail-iphone' | 'gmail-android' | 'outlook' | 'outlook-classic' | 'apple-mail' | 'iphone'

export interface Client {
  id: ClientId
  name: string
  where: 'desktop' | 'phone'
  /** Classic Outlook lays out mail with Word. */
  engine: 'browser' | 'word'
  dark: 'none' | 'partial' | 'full'
  /** What to look for in this app. */
  note: string
  darkNote: string
}

export const CLIENTS: Client[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    where: 'desktop',
    engine: 'browser',
    dark: 'none',
    note: 'Images usually load straight away, through Google’s own image servers.',
    darkNote: 'Gmail’s website goes dark around the message, but leaves the message itself light. Check the two Gmail apps as well.',
  },
  {
    id: 'gmail-iphone',
    name: 'Gmail, iPhone',
    where: 'phone',
    engine: 'browser',
    dark: 'full',
    note: 'A phone gives you about 340 pixels. Anything wider gets shrunk or scrolls.',
    darkNote:
      'The harshest of the lot. Gmail on iPhone flips every colour, so white text on a dark button turns dark on light. Images aren’t touched.',
  },
  {
    id: 'gmail-android',
    name: 'Gmail, Android',
    where: 'phone',
    engine: 'browser',
    dark: 'partial',
    note: 'A phone gives you about 340 pixels. Anything wider gets shrunk or scrolls.',
    darkNote: 'Gmail on Android lightens dark text and darkens light backgrounds, and leaves colours that already suit a dark screen.',
  },
  {
    id: 'outlook',
    name: 'Outlook',
    where: 'desktop',
    engine: 'browser',
    dark: 'partial',
    note: 'New Outlook for Windows and Outlook on the web. Both are built on a browser.',
    darkNote: 'Outlook lightens dark text and darkens light backgrounds. Images stay as they are.',
  },
  {
    id: 'outlook-classic',
    name: 'Classic Outlook',
    where: 'desktop',
    engine: 'word',
    dark: 'full',
    note: 'Lays out mail with Microsoft Word: no rounded corners, and padding only on table cells.',
    darkNote: 'Classic Outlook recolours both text and backgrounds.',
  },
  {
    id: 'apple-mail',
    name: 'Apple Mail',
    where: 'desktop',
    engine: 'browser',
    dark: 'partial',
    note: 'The most faithful of the desktop apps. If it looks wrong here, fix it first.',
    darkNote: 'Apple Mail decides message by message. This shows it recolouring yours.',
  },
  {
    id: 'iphone',
    name: 'iPhone Mail',
    where: 'phone',
    engine: 'browser',
    dark: 'partial',
    note: 'Accurate, but narrow. Phone numbers are big enough to tap from 13 pixels up.',
    darkNote: 'Like Mail on a Mac, it decides message by message. This shows it recolouring yours.',
  },
]

export const getClient = (id: ClientId) => CLIENTS.find((c) => c.id === id)!

type Rgb = [number, number, number]

export function parseColour(value: string): Rgb | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())?.[1]
  if (hex) {
    const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex
    return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(value)
  return rgb ? [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])] : null
}

function toHsl([r, g, b]: Rgb): Rgb {
  const [R, G, B] = [r / 255, g / 255, b / 255]
  const max = Math.max(R, G, B)
  const min = Math.min(R, G, B)
  const l = (max + min) / 2
  const d = max - min
  if (!d) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h = max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4
  return [h * 60, s, l]
}

function toHex([h, s, l]: Rgb): string {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      .toString(16)
      .padStart(2, '0')
  }
  return `#${f(0)}${f(8)}${f(4)}`
}

const flip = (l: number) => Math.min(0.92, Math.max(0.12, 1 - l))

/** The colour a dark theme would swap in. */
export function darken(value: string, use: 'text' | 'background', how: 'partial' | 'full'): string {
  const rgb = parseColour(value)
  if (!rgb) return value
  const [h, s, l] = toHsl(rgb)
  if (how === 'partial' && (use === 'text' ? l >= 0.5 : l <= 0.5)) return value
  // Mid tones barely move when flipped, so text gets a floor it stays readable at.
  const next = use === 'text' ? (l < 0.5 ? Math.max(0.68, flip(l)) : flip(l)) : flip(l)
  return toHex([h, s, next])
}

/** The page colour behind a message once an app goes dark. */
export const DARK_PAGE = '#1b1c1f'

const sameColour = (a: string, b: string) => String(parseColour(a)) === String(parseColour(b))

export interface Scenario {
  images: boolean
  dark: boolean
}

function hideImage(img: Element, word: boolean) {
  const doc = img.ownerDocument
  const alt = img.getAttribute('alt')?.trim() ?? ''
  const width = Number(img.getAttribute('width')) || 60
  const height = Number(img.getAttribute('height')) || (word ? 40 : 24)
  const box = doc.createElement('span')
  box.setAttribute('data-blocked', '')
  const small = width < 40
  box.setAttribute(
    'style',
    `display:block;box-sizing:border-box;width:${width}px;height:${height}px;overflow:hidden;border:1px solid #b8bcc4;font-family:Arial,sans-serif;font-size:${small ? 8 : 11}px;line-height:${small ? 9 : 14}px;color:#6b7078;padding:${small ? 1 : 4}px`,
  )
  box.textContent = alt || (small ? '' : '☒')
  img.replaceWith(box)
}

/** Rewrites signature HTML the way the chosen app would. Runs in a browser. */
export function simulate(html: string, client: Client, scenario: Scenario): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const all = [...doc.body.querySelectorAll<HTMLElement>('*')]

  if (client.engine === 'word')
    for (const el of all) {
      el.style.removeProperty('border-radius')
      el.style.removeProperty('opacity')
      if (!['TD', 'TH', 'TABLE'].includes(el.tagName)) el.style.removeProperty('padding')
      if (el.tagName === 'IMG') {
        // Word sizes images from attributes. Without them it uses the file's own size.
        for (const side of ['width', 'height'] as const) {
          const attr = el.getAttribute(side)
          el.style.setProperty(side, attr ? `${attr}px` : 'auto')
        }
      }
    }

  const how = scenario.dark ? client.dark : 'none'
  if (how !== 'none')
    for (const el of all) {
      const colour = el.style.getPropertyValue('color')
      // Placeholders aren't part of the signature, so they stay as they are.
      if (colour && !sameColour(colour, GHOST)) el.style.setProperty('color', darken(colour, 'text', how))
      const background = el.style.getPropertyValue('background-color') || el.getAttribute('bgcolor')
      if (background) {
        el.removeAttribute('bgcolor')
        el.style.setProperty('background-color', darken(background, 'background', how))
      }
      for (const side of ['border-left', 'border-top']) {
        const border = el.style.getPropertyValue(`${side}-color`)
        if (border) el.style.setProperty(`${side}-color`, darken(border, 'text', how))
      }
    }

  if (!scenario.images) for (const img of Array.from(doc.body.querySelectorAll('img'))) hideImage(img, client.engine === 'word')

  return doc.body.innerHTML
}

export const isDark = (client: Client, scenario: Scenario) => scenario.dark && client.dark !== 'none'
