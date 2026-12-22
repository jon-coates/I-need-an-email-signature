import { z } from 'zod'

/**
 * The signature document. It has three independent parts:
 * - details: the words, images and profiles (what changes from person to person)
 * - look: type, colour and icon settings
 * - layout: rows of columns of blocks (what a template provides)
 *
 * Everything that reaches the renderer goes through `parseDesign`, because a
 * design can arrive in a link that somebody else wrote.
 */

export const DETAIL_KEYS = [
  'name',
  'role',
  'company',
  'pronouns',
  'email',
  'phone',
  'mobile',
  'website',
  'address',
  'booking',
  'legal',
] as const
export type DetailKey = (typeof DETAIL_KEYS)[number]

export const IMAGE_SLOTS = ['photo', 'logo', 'banner'] as const
export type ImageSlot = (typeof IMAGE_SLOTS)[number]

export const PLATFORMS = [
  'linkedin',
  'instagram',
  'facebook',
  'x',
  'youtube',
  'tiktok',
  'github',
  'threads',
  'bluesky',
  'mastodon',
  'whatsapp',
  'behance',
  'dribbble',
  'medium',
  'pinterest',
  'vimeo',
] as const
export type Platform = (typeof PLATFORMS)[number]

export const PLATFORM_LABELS: Record<Platform, string> = {
  linkedin: 'LinkedIn',
  instagram: 'Instagram',
  facebook: 'Facebook',
  x: 'X',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  github: 'GitHub',
  threads: 'Threads',
  bluesky: 'Bluesky',
  mastodon: 'Mastodon',
  whatsapp: 'WhatsApp',
  behance: 'Behance',
  dribbble: 'Dribbble',
  medium: 'Medium',
  pinterest: 'Pinterest',
  vimeo: 'Vimeo',
}

/** Fonts that are already on people's computers, so nothing has to load. */
export const FONTS = {
  arial: { label: 'Arial', stack: 'Arial,Helvetica,sans-serif' },
  verdana: { label: 'Verdana', stack: 'Verdana,Geneva,sans-serif' },
  tahoma: { label: 'Tahoma', stack: 'Tahoma,Geneva,sans-serif' },
  trebuchet: {
    label: 'Trebuchet MS',
    stack: "'Trebuchet MS',Arial,sans-serif",
  },
  georgia: { label: 'Georgia', stack: 'Georgia,serif' },
  times: { label: 'Times New Roman', stack: "'Times New Roman',Times,serif" },
  courier: { label: 'Courier New', stack: "'Courier New',Courier,monospace" },
} as const
export type FontKey = keyof typeof FONTS

const HEX = /^#[0-9a-f]{6}$/i
// oxlint-disable-next-line no-control-regex -- removing them is the point
const line = (max: number) => z.string().transform((s) => s.replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, max))
const url = z
  .string()
  .max(1000)
  .transform((s) => s.trim())

export const imageSchema = z.object({
  src: url.default(''),
  alt: line(200).default(''),
  link: url.default(''),
  /** Natural size, once the image has loaded in a browser. */
  w: z.number().int().min(0).max(20000).default(0),
  h: z.number().int().min(0).max(20000).default(0),
})
export type SigImage = z.infer<typeof imageSchema>

const emptyImage = () => ({ src: '', alt: '', link: '', w: 0, h: 0 })

const detailsSchema = z.object({
  name: line(120).default(''),
  role: line(160).default(''),
  company: line(120).default(''),
  pronouns: line(40).default(''),
  email: line(200).default(''),
  phone: line(60).default(''),
  mobile: line(60).default(''),
  website: line(300).default(''),
  address: line(240).default(''),
  booking: line(500).default(''),
  legal: line(1200).default(''),
  images: z
    .object({
      photo: imageSchema.default(emptyImage),
      logo: imageSchema.default(emptyImage),
      banner: imageSchema.default(emptyImage),
    })
    .default(() => ({
      photo: emptyImage(),
      logo: emptyImage(),
      banner: emptyImage(),
    })),
  socials: z
    .array(z.object({ platform: z.enum(PLATFORMS), url }))
    .max(10)
    .default([]),
})
export type Details = z.infer<typeof detailsSchema>

const lookSchema = z.object({
  font: z.enum(Object.keys(FONTS) as [FontKey, ...FontKey[]]).default('arial'),
  size: z.number().min(10).max(18).default(14),
  accent: z.string().regex(HEX).default('#1f3fbf'),
  ink: z.string().regex(HEX).default('#1a1a1a'),
  muted: z.string().regex(HEX).default('#5f6368'),
  icons: z.enum(['brand', 'dark', 'grey', 'text']).default('dark'),
  iconSize: z.number().min(16).max(32).default(22),
})
export type Look = z.infer<typeof lookSchema>

const id = z
  .string()
  .min(1)
  .max(24)
  .regex(/^[\w-]+$/)
const tone = z.enum(['ink', 'muted', 'accent'])
/** An optional extra. It has no placeholder, so it only shows once it’s filled in. */
const extra = z.literal(true).optional()

const blockSchema = z.discriminatedUnion('type', [
  z.object({
    id,
    type: z.literal('text'),
    text: line(600),
    /** Added to the base size, so one setting scales the whole signature. */
    step: z.number().min(-4).max(12).default(0),
    bold: z.boolean().default(false),
    tone: tone.default('ink'),
  }),
  z.object({
    id,
    type: z.literal('contact'),
    items: z.array(z.enum(['phone', 'mobile', 'email', 'website', 'address', 'booking'])).max(6),
    flow: z.enum(['stack', 'inline']).default('stack'),
    labels: z.enum(['none', 'letter', 'word']).default('none'),
    tone: tone.default('ink'),
  }),
  z.object({
    id,
    type: z.literal('image'),
    slot: z.enum(IMAGE_SLOTS),
    width: z.number().min(16).max(600),
    shape: z.enum(['square', 'rounded', 'circle']).default('square'),
    extra,
  }),
  z.object({ id, type: z.literal('social'), extra }),
  z.object({
    id,
    type: z.literal('button'),
    label: line(60),
    /** Empty uses the booking link from the details. */
    link: url.default(''),
    extra,
  }),
  z.object({
    id,
    type: z.literal('line'),
    tone: z.enum(['accent', 'muted']).default('muted'),
  }),
  z.object({
    id,
    type: z.literal('space'),
    height: z.number().min(2).max(40).default(10),
  }),
])
export type Block = z.infer<typeof blockSchema>
export type BlockType = Block['type']

const columnSchema = z.object({
  id,
  blocks: z.array(blockSchema).max(16),
  align: z.enum(['left', 'center']).default('left'),
  valign: z.enum(['top', 'middle']).default('top'),
  /** A vertical line on the left of this column. Ignored on the first one. */
  rule: z.boolean().default(false),
})
export type Column = z.infer<typeof columnSchema>

const rowSchema = z.object({
  id,
  cols: z.array(columnSchema).min(1).max(4),
  gap: z.number().min(0).max(40).default(16),
})
export type Row = z.infer<typeof rowSchema>

export const layoutSchema = z.array(rowSchema).max(12)
export type Layout = z.infer<typeof layoutSchema>

export const designSchema = z.object({
  v: z.literal(1).default(1),
  template: z.string().max(40).default('side-by-side'),
  details: detailsSchema,
  look: lookSchema,
  layout: layoutSchema,
})
export type Design = z.infer<typeof designSchema>

export function parseDesign(value: unknown): Design | null {
  const result = designSchema.safeParse(value)
  return result.success ? result.data : null
}

export const emptyDetails = (): Details => detailsSchema.parse({})
export const defaultLook = (over: Partial<Look> = {}): Look => ({
  ...lookSchema.parse({}),
  ...over,
})
export const parseLook = (value: unknown) => lookSchema.safeParse(value)
export const parseDetails = (value: unknown) => detailsSchema.safeParse(value)

let counter = 0
/** Short ids: they only need to be unique inside one layout. */
export function newId(): string {
  counter += 1
  return `${Date.now().toString(36).slice(-4)}${counter.toString(36)}${Math.random().toString(36).slice(2, 5)}`
}

/** Allow only links that can't run code. Bare domains get https. */
export function safeUrl(value: string, kinds: 'web' | 'any' = 'web'): string {
  const raw = value.trim()
  if (!raw) return ''
  if (raw.startsWith('/') && !raw.startsWith('//')) return raw
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^[\w.-]+:\d/.test(raw) ? raw : `https://${raw}`
  try {
    const parsed = new URL(withScheme)
    const ok =
      kinds === 'web' ? ['http:', 'https:'].includes(parsed.protocol) : ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol)
    return ok ? parsed.toString() : ''
  } catch {
    return ''
  }
}
