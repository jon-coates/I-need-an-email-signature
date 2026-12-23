import { defaultLook, emptyDetails, newId, type Block, type Column, type Design, type Details, type Layout, type Look } from './model'

type NoId<T> = T extends unknown ? Omit<T, 'id'> : never
type Draft = NoId<Block>

const text = (t: string, over: Partial<Extract<Draft, { type: 'text' }>> = {}): Draft => ({
  type: 'text',
  text: t,
  step: 0,
  bold: false,
  tone: 'ink',
  ...over,
})
const contact = (over: Partial<Extract<Draft, { type: 'contact' }>> = {}): Draft => ({
  type: 'contact',
  items: ['phone', 'mobile', 'email', 'website'],
  flow: 'stack',
  labels: 'none',
  tone: 'ink',
  ...over,
})
const image = (slot: 'photo' | 'logo' | 'banner', width: number, shape: 'square' | 'rounded' | 'circle' = 'square'): Draft => ({
  type: 'image',
  slot,
  width,
  shape,
})
const social: Draft = { type: 'social' }
/** Every template takes these. They stay out of sight until they’re filled in. */
const extraSocial: Draft = { type: 'social', extra: true }
const extraButton: Draft = { type: 'button', label: 'Book a time with me', link: '', extra: true }
const extraBanner: Draft = { type: 'image', slot: 'banner', width: 320, shape: 'square', extra: true }
const legal = text('{legal}', { step: -3, tone: 'muted' })

interface DraftCol extends Partial<Omit<Column, 'id' | 'blocks'>> {
  blocks: Draft[]
}
const build = (rows: { gap?: number; cols: DraftCol[] }[]): Layout =>
  rows.map((row) => ({
    id: newId(),
    gap: row.gap ?? 16,
    cols: row.cols.map((col) => ({
      align: 'left',
      valign: 'top',
      rule: false,
      ...col,
      id: newId(),
      blocks: col.blocks.map((b) => ({ ...b, id: newId() }) as Block),
    })),
  }))

export interface Template {
  id: string
  name: string
  /** One line on who it suits. */
  blurb: string
  tags: string[]
  look: Partial<Look>
  layout: () => Layout
}

export const TEMPLATES: Template[] = [
  {
    id: 'side-by-side',
    name: 'Side by side',
    blurb: 'Photo on the left, details on the right. Narrow enough for a phone.',
    tags: ['Photo'],
    look: { accent: '#1f3fbf', font: 'arial' },
    layout: () =>
      build([
        {
          gap: 16,
          cols: [
            { blocks: [image('photo', 84, 'circle')], valign: 'top' },
            {
              rule: true,
              blocks: [
                text('{name}[ ({pronouns})]', { step: 3, bold: true }),
                text('{role}[, {company}]', { tone: 'muted' }),
                contact(),
                extraButton,
                social,
              ],
            },
          ],
        },
        { cols: [{ blocks: [extraBanner, legal] }] },
      ]),
  },
  {
    id: 'plain',
    name: 'Plain',
    blurb: 'No images at all, so there is nothing to block, break or host.',
    tags: ['No images'],
    look: { accent: '#0b6b53', font: 'arial' },
    layout: () =>
      build([
        {
          cols: [
            {
              blocks: [
                text('{name}[ ({pronouns})]', { step: 2, bold: true }),
                text('{role}[, {company}]', { tone: 'muted' }),
                contact({ labels: 'letter' }),
                extraButton,
                social,
                extraBanner,
                legal,
              ],
            },
          ],
        },
      ]),
  },
  {
    id: 'letterhead',
    name: 'Letterhead',
    blurb: 'Your logo leads, with a rule between it and your details.',
    tags: ['Logo'],
    look: { accent: '#b3261e', font: 'georgia' },
    layout: () =>
      build([
        {
          cols: [
            {
              blocks: [
                image('logo', 150),
                { type: 'line', tone: 'accent' },
                text('{name}[ ({pronouns})]', { step: 3, bold: true }),
                text('{role}', { tone: 'muted' }),
                contact({ labels: 'word' }),
                extraButton,
                social,
                extraBanner,
                legal,
              ],
            },
          ],
        },
      ]),
  },
  {
    id: 'one-line',
    name: 'One line',
    blurb: 'Your name, what you do and one number. Good for replies.',
    tags: ['No images', 'Replies'],
    look: { accent: '#1a1a1a', font: 'verdana', size: 13 },
    layout: () =>
      build([
        {
          cols: [
            {
              blocks: [
                text('{name}', { bold: true }),
                text('{role}[, {company}]', { step: -1, tone: 'muted' }),
                contact({
                  flow: 'inline',
                  items: ['mobile', 'website'],
                  tone: 'muted',
                }),
                extraButton,
                extraSocial,
                extraBanner,
                legal,
              ],
            },
          ],
        },
      ]),
  },
  {
    id: 'studio',
    name: 'Studio',
    blurb: 'Details first and a small logo to the right.',
    tags: ['Logo'],
    look: { accent: '#d14900', font: 'trebuchet' },
    layout: () =>
      build([
        {
          gap: 20,
          cols: [
            {
              valign: 'middle',
              blocks: [
                text('{name}', { step: 5, bold: true, tone: 'accent' }),
                text('{role}[, {company}]'),
                contact({ items: ['mobile', 'email', 'website'] }),
                extraButton,
              ],
            },
            {
              rule: true,
              valign: 'middle',
              blocks: [image('logo', 96), social],
              align: 'center',
            },
          ],
        },
        { cols: [{ blocks: [extraBanner, legal] }] },
      ]),
  },
  {
    id: 'book-me',
    name: 'Book a time',
    blurb: 'Adds a button for your booking link. Made for sales and support.',
    tags: ['Photo', 'Button'],
    look: { accent: '#5b2a86', font: 'tahoma' },
    layout: () =>
      build([
        {
          gap: 14,
          cols: [
            { blocks: [image('photo', 72, 'rounded')] },
            {
              blocks: [
                text('{name}[ ({pronouns})]', { step: 2, bold: true }),
                text('{role}[, {company}]', { tone: 'muted' }),
                contact({ items: ['mobile', 'email'] }),
                { type: 'button', label: 'Book a time with me', link: '' },
                extraSocial,
              ],
            },
          ],
        },
        { cols: [{ blocks: [extraBanner, legal] }] },
      ]),
  },
  {
    id: 'campaign',
    name: 'Campaign',
    blurb: 'A linked banner sits under your details for a launch or an event.',
    tags: ['Logo', 'Banner'],
    look: { accent: '#00677f', font: 'verdana', size: 13 },
    layout: () =>
      build([
        {
          gap: 16,
          cols: [
            { blocks: [image('logo', 90)], valign: 'middle' },
            {
              rule: true,
              blocks: [
                text('{name}', { step: 3, bold: true }),
                text('{role}[, {company}]', { tone: 'muted' }),
                contact({ items: ['mobile', 'email', 'website'] }),
                extraButton,
              ],
            },
          ],
        },
        { cols: [{ blocks: [image('banner', 320)] }] },
        { cols: [{ blocks: [social, legal] }] },
      ]),
  },
]

export const getTemplate = (id: string) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]

export function designFrom(templateId: string, details: Details = emptyDetails()): Design {
  const t = getTemplate(templateId)
  return {
    v: 1,
    template: t.id,
    details,
    look: defaultLook(t.look),
    layout: t.layout(),
  }
}

/** Changes the template and keeps the details, along with a colour the person chose for themselves. */
/** Keeps the accent colour if it was chosen: `picked` covers choosing the one the template already had. */
export function switchTemplate(d: Design, id: string, picked = false): Design {
  const next = designFrom(id, d.details)
  return picked || hasOwnColour(d) ? { ...next, look: { ...next.look, accent: d.look.accent } } : next
}

export const hasOwnColour = (d: Design) => d.look.accent !== defaultLook(getTemplate(d.template).look).accent

/** Compares without ids, which are different every time, or key order, which validation changes. */
const shape = (layout: Layout) =>
  JSON.stringify(layout, (key, value) => {
    if (key === 'id') return undefined
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
  })
/** Whether the layout has been changed since the template was picked. */
export const isCustom = (d: Design) => shape(d.layout) !== shape(getTemplate(d.template).layout())

/** A made-up person, with Australian numbers reserved for fiction by the ACMA. */
export const SAMPLE: Details = {
  ...emptyDetails(),
  name: 'Mina Okafor',
  role: 'Project lead',
  company: 'Banksia Studio',
  email: 'mina@example.com',
  phone: '+61 7 5550 0142',
  mobile: '+61 491 570 156',
  website: 'https://example.com',
  booking: 'https://example.com/book',
  images: {
    photo: {
      src: '/samples/photo.png',
      alt: 'Mina Okafor',
      link: '',
      w: 192,
      h: 192,
    },
    logo: {
      src: '/samples/logo.png',
      alt: 'Banksia Studio',
      link: 'https://example.com',
      w: 480,
      h: 144,
    },
    banner: {
      src: '/samples/banner.png',
      alt: 'Open studio, 14 March. Reserve a spot.',
      link: 'https://example.com/open-studio',
      w: 1000,
      h: 250,
    },
  },
  socials: [
    { platform: 'linkedin', url: 'https://www.linkedin.com/company/example' },
    { platform: 'instagram', url: 'https://www.instagram.com/example' },
  ],
}

/** A template with sample details, showing only what makes it different from the others. */
export function sampleFrom(templateId: string): Design {
  const d = designFrom(templateId, SAMPLE)
  const layout = d.layout.map((r) => ({
    ...r,
    cols: r.cols.map((c) => ({ ...c, blocks: c.blocks.filter((b) => !('extra' in b && b.extra)) })),
  }))
  return { ...d, layout }
}
