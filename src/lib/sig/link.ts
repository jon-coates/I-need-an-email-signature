import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate'
import {
  DETAIL_KEYS,
  FONTS,
  IMAGE_SLOTS,
  PLATFORMS,
  emptyDetails,
  layoutSchema,
  parseDesign,
  parseDetails,
  parseLook,
  type Design,
  type Layout,
  type Platform,
} from './model'
import { designFrom, getTemplate, TEMPLATES } from './templates'

/**
 * A signature as a link. Details are readable parameters, so a link can be
 * written by hand or by a spreadsheet. A layout that differs from its template
 * is packed into `layout`.
 *
 * Links made here put everything after the #. Browsers don't send that part to
 * the server, so names and phone numbers stay out of request logs. Links with
 * a ? also work, for tools that can only build those.
 */

const LOOK_KEYS = ['accent', 'ink', 'muted', 'font', 'icons', 'size', 'iconSize'] as const
const imageParams = (slot: string) => [slot, `${slot}Alt`, `${slot}Link`] as const

/** Layouts compare without ids, which are different every time. */
const shape = (layout: Layout) => JSON.stringify(layout, (key, value) => (key === 'id' ? undefined : value))

const toBase64Url = (bytes: Uint8Array) => {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromBase64Url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

export const packLayout = (layout: Layout) => toBase64Url(deflateSync(strToU8(JSON.stringify(layout)), { level: 9 }))

const MAX_LAYOUT_BYTES = 64_000

export function unpackLayout(packed: string): Layout | null {
  try {
    if (packed.length > 12_000) return null
    // A fixed output buffer, so a crafted link can't inflate without limit.
    const bytes = inflateSync(fromBase64Url(packed), {
      out: new Uint8Array(MAX_LAYOUT_BYTES),
    })
    const result = layoutSchema.safeParse(JSON.parse(strFromU8(bytes)))
    return result.success ? result.data : null
  } catch {
    return null
  }
}

export function toParams(design: Design): URLSearchParams {
  const p = new URLSearchParams()
  const { details, look } = design
  p.set('template', design.template)
  for (const key of DETAIL_KEYS) if (details[key].trim()) p.set(key, details[key].trim())
  for (const slot of IMAGE_SLOTS) {
    const image = details.images[slot]
    const [src, alt, link] = imageParams(slot)
    if (image.src) p.set(src, image.src)
    if (image.alt) p.set(alt, image.alt)
    if (image.link) p.set(link, image.link)
  }
  for (const s of details.socials) if (s.url) p.append(s.platform, s.url)
  const base = designFrom(design.template)
  for (const key of LOOK_KEYS) if (look[key] !== base.look[key]) p.set(key, String(look[key]))
  if (shape(design.layout) !== shape(base.layout)) p.set('layout', packLayout(design.layout))
  return p
}

/** Reads a design from parameters, ignoring anything it doesn't recognise. */
export function fromParams(p: URLSearchParams): Design | null {
  const known = ['template', 'layout', ...DETAIL_KEYS, ...LOOK_KEYS, ...PLATFORMS, ...IMAGE_SLOTS.flatMap(imageParams)]
  if (!known.some((k) => p.has(k))) return null

  const design = designFrom(getTemplate(p.get('template') ?? '').id)
  const raw: Record<string, unknown> = { ...emptyDetails() }
  for (const key of DETAIL_KEYS) raw[key] = p.get(key) ?? ''
  raw.images = Object.fromEntries(
    IMAGE_SLOTS.map((slot) => {
      const [src, alt, link] = imageParams(slot)
      return [
        slot,
        {
          src: p.get(src) ?? '',
          alt: p.get(alt) ?? '',
          link: p.get(link) ?? '',
        },
      ]
    }),
  )
  raw.socials = [...p.entries()]
    .filter((e): e is [Platform, string] => (PLATFORMS as readonly string[]).includes(e[0]))
    .slice(0, 10)
    .map(([platform, url]) => ({ platform, url }))
  const details = parseDetails(raw)
  if (details.success) design.details = details.data

  for (const key of LOOK_KEYS) {
    const value = p.get(key)
    if (value === null) continue
    const typed =
      key === 'size' || key === 'iconSize'
        ? Number(value)
        : key === 'accent' || key === 'ink' || key === 'muted'
          ? `#${value.replace('#', '').toLowerCase()}`
          : value
    // One bad value shouldn't throw away the others.
    const next = parseLook({ ...design.look, [key]: typed })
    if (next.success) design.look = next.data
  }

  const packed = p.get('layout')
  if (packed) design.layout = unpackLayout(packed) ?? design.layout
  return parseDesign(design)
}

export function readLocation(loc: { search: string; hash: string }): Design | null {
  return fromParams(new URLSearchParams(loc.hash.replace(/^#/, ''))) ?? fromParams(new URLSearchParams(loc.search))
}

export const toLink = (design: Design, origin: string) => `${origin}/build#${toParams(design)}`

/** Keeps what a team shares and clears what belongs to one person. */
export function forTeam(design: Design): Design {
  const { details } = design
  return {
    ...design,
    details: {
      ...details,
      name: '',
      role: '',
      pronouns: '',
      email: '',
      mobile: '',
      booking: '',
      images: {
        ...details.images,
        photo: { src: '', alt: '', link: '', w: 0, h: 0 },
      },
    },
  }
}

const HEADINGS: Record<string, string> = {
  'full name': 'name',
  'job title': 'role',
  title: 'role',
  position: 'role',
  'email address': 'email',
  'e-mail': 'email',
  telephone: 'phone',
  'phone number': 'phone',
  'mobile number': 'mobile',
  'photo url': 'photo',
  headshot: 'photo',
}

/** Splits one line of CSV or pasted spreadsheet cells. */
function cells(line: string, separator: string): string[] {
  const out: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < line.length; i += 1) {
    const c = line[i]
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') {
        cell += '"'
        i += 1
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && !cell) quoted = true
    else if (c === separator) {
      out.push(cell.trim())
      cell = ''
    } else cell += c
  }
  out.push(cell.trim())
  return out
}

export interface TeamResult {
  people: { name: string; link: string }[]
  /** Column headings that don't match a detail. */
  ignored: string[]
  problem: string
}

/** One link per row of a pasted spreadsheet. The first row names the columns. */
export function teamLinks(pasted: string, base: Design, origin: string): TeamResult {
  const lines = pasted.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2)
    return {
      people: [],
      ignored: [],
      problem: lines.length ? 'Add at least one row under the headings.' : '',
    }
  const separator = lines[0].includes('\t') ? '\t' : ','
  const allowed = [...DETAIL_KEYS, ...PLATFORMS, 'photo'] as string[]
  const raw = cells(lines[0], separator)
  const keys = raw.map((h) => {
    const k = h.toLowerCase()
    return HEADINGS[k] ?? k
  })
  if (!keys.includes('name'))
    return {
      people: [],
      ignored: [],
      problem: 'The first row needs a “name” column, so each link can be labelled.',
    }
  const shared = toParams(forTeam(base))
  const people = lines.slice(1, 501).flatMap((line) => {
    const row = cells(line, separator)
    const p = new URLSearchParams(shared)
    keys.forEach((key, i) => {
      if (allowed.includes(key) && row[i]) p.set(key, row[i])
    })
    const name = p.get('name')
    if (!name) return []
    if (p.get('photo') && !p.get('photoAlt')) p.set('photoAlt', name)
    return [{ name, link: `${origin}/build#${p}` }]
  })
  return {
    people,
    ignored: raw.filter((_, i) => !allowed.includes(keys[i])),
    problem: '',
  }
}

export const TEMPLATE_IDS = TEMPLATES.map((t) => t.id)
export const FONT_KEYS = Object.keys(FONTS)
