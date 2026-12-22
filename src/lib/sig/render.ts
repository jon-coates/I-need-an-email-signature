import { FONTS, PLATFORM_LABELS, safeUrl, type Block, type Column, type Design, type DetailKey, type Details, type Row } from './model'

/**
 * Turns a design into the HTML that gets pasted into a mail app.
 *
 * A signature is a fragment inside somebody else's email. Compose boxes drop
 * <style> and <head>, so there is nothing to hang a media query or class on:
 * every rule is inline and the structure is plain tables. Padding only goes on
 * table cells, because classic Outlook ignores it elsewhere, and images carry
 * width and height attributes, because it ignores the CSS versions.
 */

export interface RenderOptions {
  /** Site origin, put in front of images this site hosts (icons, samples). */
  origin?: string
  /** Stand-ins for empty details, drawn faintly. Preview only. */
  ghosts?: Details
  /** Adds data-b attributes so the editor can tell what was clicked. */
  editable?: boolean
}

export const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

export const telHref = (phone: string) => {
  // "+61 (0)2 …" is written for people. The bracketed zero must not be dialled.
  const cleaned = phone.replace(/\(0\)/g, '')
  return `tel:${cleaned.trim().startsWith('+') ? '+' : ''}${cleaned.replace(/\D/g, '')}`
}

export const displayUrl = (value: string) =>
  value
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/$/, '')

/** A mid grey that shows up on light and dark pages. */
export const GHOST = '#94989f'
const TOKEN = /\{(\w+)\}/g
const EDGE = /^[\s,|·•/–-]+|[\s,|·•/–-]+$/g

const isDetailKey = (key: string): key is DetailKey =>
  ['name', 'role', 'company', 'pronouns', 'email', 'phone', 'mobile', 'website', 'address', 'booking', 'legal'].includes(key)

function hrefFor(key: DetailKey, value: string): string {
  if (key === 'email') return /^\S+@\S+$/.test(value.trim()) ? `mailto:${value.trim()}` : ''
  if (key === 'phone' || key === 'mobile') return /\d/.test(value) ? telHref(value) : ''
  if (key === 'website' || key === 'booking') return safeUrl(value)
  return ''
}

function shown(key: DetailKey, value: string): string {
  if (key === 'website') return displayUrl(value)
  if (key === 'booking') return 'Book a time'
  return value.trim()
}

/**
 * Resolves "{role}[, {company}]". A part in square brackets disappears when a
 * detail inside it is empty, and separators left on the ends are trimmed.
 */
export function resolveText(template: string, has: (key: DetailKey) => boolean): string {
  const grouped = template.replace(/\[([^[\]]*)\]/g, (_, inner: string) => {
    const keys = [...inner.matchAll(TOKEN)].map((m) => m[1])
    return keys.every((k) => isDetailKey(k) && has(k)) ? inner : ''
  })
  const keys = [...grouped.matchAll(TOKEN)].map((m) => m[1])
  if (keys.length && !keys.some((k) => isDetailKey(k) && has(k))) return ''
  const kept = grouped.replace(TOKEN, (token, key: string) => (isDetailKey(key) && has(key) ? token : ''))
  return kept === template ? kept : kept.replace(EDGE, '').replace(/ {2,}/g, ' ')
}

interface Ctx {
  d: Design
  o: RenderOptions
  value: (key: DetailKey) => { text: string; ghost: boolean }
}

function context(design: Design, options: RenderOptions): Ctx {
  return {
    d: design,
    o: options,
    value: (key) => {
      const own = design.details[key].trim()
      if (own) return { text: own, ghost: false }
      const ghost = options.ghosts?.[key]?.trim() ?? ''
      return { text: ghost, ghost: ghost !== '' }
    },
  }
}

const colourOf = (ctx: Ctx, tone: 'ink' | 'muted' | 'accent') => ctx.d.look[tone]

function anchor(href: string, inner: string, colour: string): string {
  return `<a href="${escapeHtml(href)}" target="_blank" style="color:${colour};text-decoration:none">${inner}</a>`
}

function detailHtml(ctx: Ctx, key: DetailKey, colour: string): string {
  const { text, ghost } = ctx.value(key)
  if (!text) return ''
  const label = escapeHtml(shown(key, text))
  if (ghost) return `<span style="color:${GHOST}">${label}</span>`
  const href = hrefFor(key, text)
  return href ? anchor(href, label, colour) : label
}

function font(ctx: Ctx, step: number, colour: string, bold = false): string {
  const size = Math.max(9, ctx.d.look.size + step)
  return `font-family:${FONTS[ctx.d.look.font].stack};font-size:${size}px;line-height:${Math.round(size * 1.45)}px;color:${colour}${bold ? ';font-weight:bold' : ''}`
}

const CONTACT_LABEL = {
  phone: ['P', 'Phone'],
  mobile: ['M', 'Mobile'],
  email: ['E', 'Email'],
  website: ['W', 'Web'],
  address: ['A', 'Address'],
  booking: ['B', 'Meet'],
} as const

const absolute = (ctx: Ctx, src: string) => (src.startsWith('/') ? `${ctx.o.origin ?? ''}${src}` : src)

export function iconPath(platform: string, style: 'brand' | 'dark' | 'grey') {
  return `/icons/${style}/${platform}.png`
}

/** The inside of one block, or '' when it has nothing to show. */
function blockBody(ctx: Ctx, block: Block): { html: string; style: string } | null {
  const { details, look } = ctx.d
  const samples = 'extra' in block && block.extra ? undefined : ctx.o.ghosts
  switch (block.type) {
    case 'text': {
      const text = resolveText(block.text, (k) => ctx.value(k).text !== '')
      if (!text.trim()) return null
      const colour = colourOf(ctx, block.tone)
      const parts = text.split(/(\{\w+\})/).map((part) => {
        const key = /^\{(\w+)\}$/.exec(part)?.[1]
        return key && isDetailKey(key) ? detailHtml(ctx, key, colour) : escapeHtml(part)
      })
      return {
        html: parts.join(''),
        style: font(ctx, block.step, colour, block.bold),
      }
    }
    case 'contact': {
      const colour = colourOf(ctx, block.tone)
      const lines = block.items.flatMap((key) => {
        const html = detailHtml(ctx, key, colour)
        if (!html) return []
        const label = block.labels === 'none' ? '' : CONTACT_LABEL[key][block.labels === 'letter' ? 0 : 1]
        return [label ? `<span style="color:${look.accent}">${label}</span>&nbsp; ${html}` : html]
      })
      if (!lines.length) return null
      return {
        html: lines.join(block.flow === 'stack' ? '<br>' : ` <span style="color:${look.muted}">&nbsp;|&nbsp;</span> `),
        style: font(ctx, -1, colour),
      }
    }
    case 'image': {
      const own = details.images[block.slot]
      const ghost = !own.src && samples?.images[block.slot].src
      const image = ghost ? samples!.images[block.slot] : own
      const src = safeUrl(image.src)
      if (!src) return null
      const height = image.w && image.h ? Math.round((block.width * image.h) / image.w) : 0
      const radius = block.shape === 'circle' ? 'border-radius:50%;' : block.shape === 'rounded' ? 'border-radius:8px;' : ''
      const img = `<img src="${escapeHtml(absolute(ctx, src))}" alt="${escapeHtml(image.alt)}" width="${block.width}"${height ? ` height="${height}"` : ''} border="0" style="display:block;${radius}width:${block.width}px;${height ? `height:${height}px;` : ''}${ghost ? 'opacity:.4;' : ''}${font(ctx, -2, look.muted)}">`
      const link = safeUrl(own.link)
      return {
        html: link ? anchor(link, img, look.accent) : img,
        style: 'line-height:0',
      }
    }
    case 'social': {
      const list = details.socials.filter((s) => safeUrl(s.url))
      const ghosts = list.length ? [] : (samples?.socials ?? [])
      const all = list.length ? list : ghosts
      if (!all.length) return null
      if (look.icons === 'text') {
        const colour = ghosts.length ? GHOST : look.accent
        return {
          html: all
            .map((s) => anchor(safeUrl(s.url), PLATFORM_LABELS[s.platform], colour))
            .join(` <span style="color:${look.muted}">&nbsp;|&nbsp;</span> `),
          style: font(ctx, -1, colour),
        }
      }
      const style = look.icons
      const cells = all.map((s, i) => {
        const label = PLATFORM_LABELS[s.platform]
        const img = `<img src="${escapeHtml(absolute(ctx, iconPath(s.platform, style)))}" alt="${label}" width="${look.iconSize}" height="${look.iconSize}" border="0" style="display:block;${ghosts.length ? 'opacity:.4;' : ''}font-size:10px;color:${look.muted}">`
        return `<td style="padding:0 ${i === all.length - 1 ? 0 : 8}px 0 0">${anchor(safeUrl(s.url), img, look.muted)}</td>`
      })
      return {
        html: `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${cells.join('')}</tr></table>`,
        style: '',
      }
    }
    case 'button': {
      const link = safeUrl(block.link || details.booking)
      const ghost = !link && samples
      if ((!link && !ghost) || !block.label.trim()) return null
      const text = readableOn(look.accent)
      const label = `<span style="color:${text}">${escapeHtml(block.label)}</span>`
      return {
        html: `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${look.accent}" style="background-color:${look.accent};border-radius:4px;padding:7px 14px;${font(ctx, -1, text, true)}${ghost ? ';opacity:.4' : ''}">${link ? anchor(link, label, text) : label}</td></tr></table>`,
        style: '',
      }
    }
    case 'line':
      return {
        html: '&nbsp;',
        style: `border-top:1px solid ${block.tone === 'accent' ? look.accent : '#c9ccd1'};font-size:1px;line-height:1px;height:1px`,
      }
    case 'space':
      return {
        html: '&nbsp;',
        style: `font-size:1px;line-height:${block.height}px;height:${block.height}px`,
      }
  }
}

/** Space above a block, so stacks look right without adding Space blocks. */
function topGap(block: Block, previous: Block | null): number {
  if (!previous || block.type === 'space' || previous.type === 'space') return 0
  if (block.type === 'text' && previous.type === 'text') return 0
  if (block.type === 'line' || previous.type === 'line') return 10
  if (block.type === 'contact' || previous.type === 'contact') return block.type === 'text' ? 6 : 8
  return 10
}

function visibleBlocks(ctx: Ctx, col: Column) {
  return col.blocks.flatMap((block) => {
    const body = blockBody(ctx, block)
    return body ? [{ block, ...body }] : []
  })
}

function columnHtml(ctx: Ctx, col: Column): string {
  const blocks = visibleBlocks(ctx, col)
  if (!blocks.length) return ''
  const align = col.align === 'center' ? ' align="center"' : ''
  const rows = blocks.map(({ block, html, style }, i) => {
    const gap = topGap(block, blocks[i - 1]?.block ?? null)
    const css = [gap ? `padding:${gap}px 0 0` : 'padding:0', style].filter(Boolean).join(';')
    const mark = ctx.o.editable ? ` data-b="${block.id}"` : ''
    // A line's own border would sit above its padding, so it gets a spacer row.
    if (block.type === 'line') {
      const spacer = gap ? `<tr><td style="padding:0;font-size:1px;line-height:${gap}px;height:${gap}px">&nbsp;</td></tr>` : ''
      return `${spacer}<tr><td${mark} style="padding:0;${style}">${html}</td></tr>`
    }
    return `<tr><td${align}${mark} style="${css}">${html}</td></tr>`
  })
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"${align}>${rows.join('')}</table>`
}

function rowHtml(ctx: Ctx, row: Row): string {
  const cols = row.cols.map((col) => ({ col, html: columnHtml(ctx, col) })).filter((c) => c.html)
  if (!cols.length) return ''
  if (cols.length === 1) return cols[0].html
  const cells = cols.map(({ col, html }, i) => {
    const next = cols[i + 1]?.col
    const right = next ? (next.rule ? row.gap : 0) : 0
    const left = i ? row.gap : 0
    const rule = i && col.rule ? `border-left:2px solid ${ctx.d.look.accent};` : ''
    return `<td valign="${col.valign}" style="${rule}vertical-align:${col.valign};padding:0 ${right}px 0 ${left}px">${html}</td>`
  })
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${cells.join('')}</tr></table>`
}

export function renderHtml(design: Design, options: RenderOptions = {}): string {
  const ctx = context(design, options)
  const rows = design.layout.map((row) => rowHtml(ctx, row)).filter(Boolean)
  if (!rows.length) return ''
  const body = rows.map((html, i) => `<tr><td style="padding:${i ? 12 : 0}px 0 0">${html}</td></tr>`).join('')
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse">${body}</table>`
}

/** What a screen reader or a text-only mail app gets, in order. */
export interface ReadingItem {
  kind: 'text' | 'link' | 'image' | 'missing'
  text: string
}

export function readingOrder(design: Design, options: RenderOptions = {}): ReadingItem[] {
  const ctx = context(design, options)
  const out: ReadingItem[] = []
  for (const row of design.layout)
    for (const col of row.cols)
      for (const { block } of visibleBlocks(ctx, col)) {
        if (block.type === 'text')
          out.push({
            kind: 'text',
            text: resolveText(block.text, (k) => ctx.value(k).text !== '').replace(TOKEN, (_, k: DetailKey) => shown(k, ctx.value(k).text)),
          })
        else if (block.type === 'contact')
          for (const key of block.items) {
            const { text } = ctx.value(key)
            if (text)
              out.push({
                kind: hrefFor(key, text) ? 'link' : 'text',
                text: shown(key, text),
              })
          }
        else if (block.type === 'image') {
          const own = design.details.images[block.slot]
          const image = own.src ? own : ctx.o.ghosts?.images[block.slot]
          out.push(
            image?.alt
              ? { kind: 'image', text: image.alt }
              : {
                  kind: 'missing',
                  text: `${block.slot === 'photo' ? 'Photo' : block.slot === 'logo' ? 'Logo' : 'Banner'} with no description`,
                },
          )
        } else if (block.type === 'social')
          for (const s of design.details.socials.length ? design.details.socials : (ctx.o.ghosts?.socials ?? []))
            out.push({ kind: 'link', text: PLATFORM_LABELS[s.platform] })
        else if (block.type === 'button') out.push({ kind: 'link', text: block.label })
      }
  return out
}

/** The text/plain half: copied beside the HTML, and shown by text-only apps. */
export function renderText(design: Design, options: RenderOptions = {}): string {
  const ctx = context(design, options)
  const lines: string[] = []
  for (const row of design.layout)
    for (const col of row.cols)
      for (const { block } of visibleBlocks(ctx, col)) {
        if (block.type === 'text')
          lines.push(
            resolveText(block.text, (k) => ctx.value(k).text !== '').replace(TOKEN, (_, k: DetailKey) =>
              k === 'website' || k === 'booking' ? ctx.value(k).text : shown(k, ctx.value(k).text),
            ),
          )
        else if (block.type === 'contact')
          for (const key of block.items) {
            const { text } = ctx.value(key)
            if (text) lines.push(key === 'booking' ? `Book a time: ${text}` : text)
          }
        else if (block.type === 'social') for (const s of design.details.socials) lines.push(`${PLATFORM_LABELS[s.platform]}: ${s.url}`)
        else if (block.type === 'button') lines.push(`${block.label}: ${block.link || design.details.booking}`)
        else if (block.type === 'image' && design.details.images[block.slot].link)
          lines.push(`${design.details.images[block.slot].alt || block.slot}: ${design.details.images[block.slot].link}`)
      }
  return lines.join('\n')
}

export function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

/** Reads a colour the way people paste them: 1f3fbf, #13b, or 31, 63, 191. */
export function readColour(input: string): string | null {
  const text = input.trim().toLowerCase()
  const hex = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/.exec(text)?.[1]
  if (hex) return `#${hex.length === 3 ? hex.replace(/./g, '$&$&') : hex}`
  const rgb = /^(?:rgb\()?\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)?$/.exec(text)?.slice(1).map(Number)
  if (!rgb || rgb.some((n) => n > 255)) return null
  return `#${rgb.map((n) => n.toString(16).padStart(2, '0')).join('')}`
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export const readableOn = (background: string) =>
  contrast('#ffffff', background) >= contrast('#111111', background) ? '#ffffff' : '#111111'
