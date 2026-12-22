import { IMAGE_SLOTS, safeUrl, type Block, type Design, type ImageSlot } from './model'
import { updateBlock, usesSlot } from './edit'
import { DARK_PAGE, darken } from './clients'
import { assessImageUrl, type Probe } from './image-url'
import { contrast, escapeHtml, readableOn } from './render'

export type Level = 'fix' | 'consider' | 'good'
/** Where in the editor to go to sort it out. */
export type Target = 'details' | 'images' | 'look' | 'layout'

export interface Check {
  id: string
  level: Level
  title: string
  /** One plain sentence on what to do. Always shown. */
  detail: string
  /** The reason, for people who want it. */
  why: string
  /** The specifics, for people who build email. */
  technical?: string
  learn?: string
  target?: Target
  fix?: { label: string; apply: (d: Design) => Design }
  /** Offers to switch the preview to dark mode. */
  showDark?: boolean
}

export const GMAIL_LIMIT = 10_000
const PHONEISH = /(?:\+?\d[\s().-]?){8,}/
const EMAILISH = /\S+@\S+\.\w+/

const SLOT_NAME: Record<ImageSlot, string> = {
  photo: 'photo',
  logo: 'logo',
  banner: 'banner',
}

const blocks = (d: Design): Block[] => d.layout.flatMap((r) => r.cols.flatMap((c) => c.blocks))

/** Roughly how wide the signature is at least: its images, buttons and gaps. */
export function minWidth(d: Design): number {
  return Math.max(
    0,
    ...d.layout.map((r) => {
      const cols = r.cols.filter((c) => c.blocks.length)
      return cols.reduce((sum, c, i) => {
        const widths = c.blocks.map((b) =>
          b.type === 'image' && d.details.images[b.slot].src
            ? b.width
            : b.type === 'text' || b.type === 'contact'
              ? 150
              : b.type === 'social' && d.look.icons !== 'text'
                ? d.details.socials.length * (d.look.iconSize + 8)
                : 0,
        )
        return sum + Math.max(0, ...widths) + (i ? r.gap * (c.rule ? 2 : 1) : 0)
      }, 0)
    }),
  )
}

/** Whether a detail is somewhere in the layout as real text. */
function showsAsText(d: Design, key: string): boolean {
  return blocks(d).some(
    (b) => (b.type === 'text' && b.text.includes(`{${key}}`)) || (b.type === 'contact' && (b.items as string[]).includes(key)),
  )
}

const international = (phone: string): string | null => {
  const digits = phone.replace(/\D/g, '')
  // Australian numbers only: a leading 0 means something else elsewhere.
  return /^0[23478]\d{8}$/.test(digits)
    ? `+61 ${digits
        .slice(1)
        .replace(/^(4\d\d)(\d{3})(\d{3})$/, '$1 $2 $3')
        .replace(/^(\d)(\d{4})(\d{4})$/, '$1 $2 $3')}`
    : null
}

export function runChecks(design: Design, html: string, probes: Partial<Record<ImageSlot, Probe>> = {}, siteHost = ''): Check[] {
  const { details, look } = design
  const out: Check[] = []
  const add = (c: Check) => out.push(c)

  if (!details.name.trim())
    add({
      id: 'name',
      level: 'fix',
      title: 'Add your name',
      detail: 'It’s the one thing every signature needs.',
      why: 'Your address might not say who you are, and a forwarded email often loses the sender’s name.',
      target: 'details',
    })

  // Contact details have to be text.
  const contactKeys = (['email', 'phone', 'mobile', 'website', 'booking'] as const).filter(
    (k) => details[k].trim() && (showsAsText(design, k) || (k === 'booking' && blocks(design).some((b) => b.type === 'button'))),
  )
  const imageTalk = IMAGE_SLOTS.filter(
    (s) => usesSlot(design, s) && (PHONEISH.test(details.images[s].alt) || EMAILISH.test(details.images[s].alt)),
  )
  if (imageTalk.length)
    add({
      id: 'contact-in-image',
      level: 'fix',
      title: 'Take contact details out of the image',
      detail: `The description of your ${SLOT_NAME[imageTalk[0]]} includes a phone number or email. If those are drawn in the picture, move them to the details.`,
      why: 'Nobody can tap, copy or search for a number in a picture, and it disappears when images are off.',
      learn: 'contact-details-in-images',
      target: 'images',
    })
  if (!contactKeys.length)
    add({
      id: 'no-contact',
      level: details.name.trim() ? 'fix' : 'consider',
      title: 'Add a way to reach you',
      detail: 'Put in a phone number, email or website, and make sure the layout shows it.',
      why: 'If your details only live in an image or an attachment, people who block images never see them.',
      learn: 'contact-details-in-images',
      target: 'details',
    })
  else if (!imageTalk.length)
    add({
      id: 'contact-text',
      level: 'good',
      title: 'Your contact details are real text',
      detail: 'People can tap, copy and search for them, with or without images.',
      why: 'Images are blocked, stripped or shown as attachments in some mail apps. Text isn’t.',
      technical: 'Phone numbers use tel: links and email addresses use mailto: links.',
      learn: 'contact-details-in-images',
    })

  // Images.
  let imagesUsed = 0
  let imagesFine = 0
  for (const slot of IMAGE_SLOTS) {
    if (!usesSlot(design, slot)) continue
    const image = details.images[slot]
    if (!image.src) continue
    imagesUsed += 1
    const before = out.length
    const name = SLOT_NAME[slot]
    const block = blocks(design).find((b) => b.type === 'image' && b.slot === slot) as Extract<Block, { type: 'image' }>
    const verdict = assessImageUrl(image.src)
    const probe = probes[slot]
    if (!verdict.ok) {
      const http = /^http:\/\//i.test(image.src)
      add({
        id: `${slot}-url`,
        level: 'fix',
        title: `Move your ${name} somewhere public`,
        detail: verdict.problem,
        why: verdict.why,
        learn: 'hosting-images',
        target: 'images',
        ...(http && {
          title: `Use the secure link for your ${name}`,
          fix: {
            label: 'Switch to https',
            apply: (d: Design) => ({
              ...d,
              details: {
                ...d.details,
                images: {
                  ...d.details.images,
                  [slot]: {
                    ...d.details.images[slot],
                    src: d.details.images[slot].src.replace(/^http:/i, 'https:'),
                  },
                },
              },
            }),
          },
        }),
      })
    } else if (probe?.state === 'failed')
      add({
        id: `${slot}-load`,
        level: 'fix',
        title: `Your ${name} isn’t loading`,
        detail: 'Open the link in a private window. If you don’t see just the image, other people won’t either.',
        why: 'The link may need a sign-in, open a page instead of a picture, or have a typo.',
        learn: 'hosting-images',
        target: 'images',
      })
    else if (probe?.state === 'loaded') {
      if (probe.w < block.width * 1.5)
        add({
          id: `${slot}-small`,
          level: 'consider',
          title: `Your ${name} may look soft`,
          detail: `It’s ${probe.w} pixels wide and shown at ${block.width}. Use one that’s ${block.width * 2} wide.`,
          why: 'Phones and newer laptops pack two or three pixels into the space of one, so an image needs twice its display size to look sharp.',
          learn: 'hosting-images',
          target: 'images',
        })
      if ((probe.bytes ?? 0) > 150_000 || probe.w > block.width * 6)
        add({
          id: `${slot}-heavy`,
          level: 'consider',
          title: `Your ${name} is bigger than it needs to be`,
          detail: probe.bytes
            ? `It’s ${Math.round(probe.bytes / 1024)} KB. Aim for under 50.`
            : `It’s ${probe.w} pixels wide and shown at ${block.width}. Resize it to ${block.width * 2}.`,
          why: 'It loads with every email you send, often on mobile data.',
          learn: 'hosting-images',
          target: 'images',
        })
    }
    if (!image.alt.trim())
      add({
        id: `${slot}-alt`,
        level: 'fix',
        title: `Describe your ${name}`,
        detail:
          slot === 'photo'
            ? 'Your name is enough.'
            : slot === 'logo'
              ? 'Use the company name, without the word “logo”.'
              : 'Repeat every word that’s on the banner.',
        why: 'The description stands in for the picture when images are off, and it’s what a screen reader says out loud.',
        technical: 'This is the alt attribute. Without one, some screen readers read out the file name.',
        learn: 'accessibility',
        target: 'images',
        ...((slot === 'photo' ? details.name : slot === 'logo' ? details.company : '') && {
          fix: {
            label: `Use “${slot === 'photo' ? details.name : details.company}”`,
            apply: (d: Design) => ({
              ...d,
              details: {
                ...d.details,
                images: {
                  ...d.details.images,
                  [slot]: {
                    ...d.details.images[slot],
                    alt: slot === 'photo' ? d.details.name : d.details.company,
                  },
                },
              },
            }),
          },
        }),
      })
    if (out.length === before) imagesFine += 1
    if (block.shape !== 'square')
      add({
        id: `${slot}-round`,
        level: 'consider',
        title: 'Classic Outlook will show square corners',
        detail: `Everyone else sees your ${name} ${block.shape === 'circle' ? 'as a circle' : 'with rounded corners'}. To get it everywhere, use the image helper to cut the shape into the file.`,
        why: 'Classic Outlook lays out email with Microsoft Word, which ignores rounded corners.',
        technical: 'border-radius has no support in Outlook for Windows. A PNG with transparent corners works everywhere.',
        learn: 'why-tables',
        target: 'images',
        fix: {
          label: 'Already cut to shape',
          apply: (d) => ({
            ...d,
            layout: updateBlock(d.layout, block.id, { shape: 'square' }),
          }),
        },
      })
  }
  if (imagesUsed && imagesFine === imagesUsed)
    add({
      id: 'images-good',
      level: 'good',
      title: 'Your images are in a good place',
      detail: 'They’re on secure public links and have descriptions.',
      why: 'The link in your signature is loaded again every time somebody opens one of your emails, so it has to keep working.',
      learn: 'hosting-images',
    })

  if (siteHost && look.icons !== 'text' && details.socials.length && blocks(design).some((b) => b.type === 'social'))
    add({
      id: 'icons-host',
      level: 'consider',
      title: 'Your social icons load from this site',
      detail: 'That works. If you’d rather not depend on us, switch the icons to text links or host copies yourself.',
      why: 'If this site ever closed, the icons in emails you’d already sent would stop loading. The links would still work.',
      technical: `They’re static files under ${siteHost}/icons, and they’re in the open source repository.`,
      learn: 'hosting-images',
      target: 'look',
      fix: {
        label: 'Use text links',
        apply: (d) => ({ ...d, look: { ...d.look, icons: 'text' } }),
      },
    })

  // Colour.
  const low = (['ink', 'muted', 'accent'] as const).filter(
    (tone) =>
      contrast(look[tone], '#ffffff') < 4.5 &&
      blocks(design).some((b) =>
        tone === 'accent'
          ? (b.type === 'text' && b.tone === 'accent') || (b.type === 'contact' && (b.labels !== 'none' || b.tone === 'accent'))
          : (b.type === 'text' || b.type === 'contact') && b.tone === tone,
      ),
  )
  if (low.length)
    add({
      id: 'contrast',
      level: 'fix',
      title: 'Some of your text is too pale',
      detail: `The ${low[0] === 'ink' ? 'main text' : low[0] === 'muted' ? 'quiet text' : 'accent'} colour is hard to read on white. Pick a darker one.`,
      why: 'Low contrast is hard work for anyone in bright light, and for people with low vision.',
      technical: `${contrast(look[low[0]], '#ffffff').toFixed(1)}:1 against white. WCAG AA asks for 4.5:1.`,
      learn: 'accessibility',
      target: 'look',
    })

  // Dark mode. Apps recolour text and backgrounds and leave images alone.
  const shownTones = new Set(
    blocks(design).flatMap((b) => {
      if (b.type === 'text') return [b.tone]
      if (b.type === 'contact') return b.labels === 'none' ? [b.tone] : [b.tone, 'accent' as const]
      return b.type === 'social' && details.socials.length && look.icons === 'text' ? ['accent' as const] : []
    }),
  )
  const worst = Math.min(
    99,
    ...(['partial', 'full'] as const).flatMap((how) => [
      ...[...shownTones].map((t) => contrast(darken(look[t], 'text', how), DARK_PAGE)),
      ...(blocks(design).some((b) => b.type === 'button' && (b.link || details.booking))
        ? [contrast(darken(readableOn(look.accent), 'text', how), darken(look.accent, 'background', how))]
        : []),
    ]),
  )
  const vanishing = IMAGE_SLOTS.find((s) => {
    const probe = probes[s]
    return usesSlot(design, s) && probe?.state === 'loaded' && probe.dark
  })
  const DARK_WHY =
    'You can’t switch this off from a signature. The Gmail apps, Outlook and Apple Mail swap colours themselves, each in its own way.'
  const DARK_TECH =
    'Gmail on iPhone inverts everything, Gmail on Android and new Outlook invert partially, and Gmail’s website leaves the message light. The color-scheme meta tag and prefers-color-scheme need a <head> or <style>, which a signature doesn’t have.'
  if (vanishing)
    add({
      id: 'dark-image',
      level: 'fix',
      title: `Your ${SLOT_NAME[vanishing]} disappears in dark mode`,
      detail: 'It’s dark with a see-through background. Use the image helper to put it on white, or use a mid-tone version.',
      why: 'Mail apps turn the page dark but don’t change your images, so dark artwork ends up on a dark page.',
      technical: DARK_TECH,
      learn: 'dark-mode',
      target: 'images',
      showDark: true,
    })
  if (worst < 3)
    add({
      id: 'dark-text',
      level: 'consider',
      title: 'Some colours are hard to read in dark mode',
      detail: 'Try an accent colour that’s a little darker or brighter, then look at the Gmail iPhone preview.',
      why: DARK_WHY,
      technical: `${worst.toFixed(1)}:1 at its lowest once an app has recoloured it. ${DARK_TECH}`,
      learn: 'dark-mode',
      target: 'look',
      showDark: true,
    })
  else if (!vanishing && details.name.trim())
    add({
      id: 'dark-good',
      level: 'good',
      title: 'Your colours hold up in dark mode',
      detail: 'Text stays readable after Gmail, Outlook and Apple Mail recolour it. Have a look at your images too.',
      why: DARK_WHY,
      technical: DARK_TECH,
      learn: 'dark-mode',
      showDark: true,
    })

  // Size.
  const smallest = Math.min(
    ...blocks(design).flatMap((b) =>
      b.type === 'text' && !b.text.includes('{legal}') ? [look.size + b.step] : b.type === 'contact' ? [look.size - 1] : [99],
    ),
  )
  if (smallest < 12)
    add({
      id: 'small-text',
      level: 'consider',
      title: 'Some of your text is small',
      detail: 'Make the text size 13 or more so phone numbers are easy to read and tap.',
      why: 'Mail apps don’t enlarge a signature on a phone the way they might a whole newsletter.',
      learn: 'accessibility',
      target: 'look',
      fix: {
        label: 'Make it 14',
        apply: (d) => ({ ...d, look: { ...d.look, size: 14 } }),
      },
    })

  const width = minWidth(design)
  if (width > 340)
    add({
      id: 'width',
      level: width > 480 ? 'fix' : 'consider',
      title: 'It’s too wide for a phone',
      detail: `It needs about ${width} pixels and a phone has around 340. Use smaller images or move a column underneath.`,
      why: 'When an email is wider than the screen, the mail app shrinks everything or makes people scroll sideways.',
      technical: 'Media queries can’t help. Compose boxes strip the style block they need, so one layout has to fit every screen.',
      learn: 'why-tables',
      target: 'layout',
    })

  if (html.length > GMAIL_LIMIT)
    add({
      id: 'gmail-limit',
      level: 'fix',
      title: 'It’s too long for Gmail',
      detail: `The code is ${html.length.toLocaleString('en-AU')} characters and Gmail stops at 10,000. Shorten the small print or remove some blocks.`,
      why: 'Gmail counts the code behind your signature as well as the words you can see.',
      learn: 'why-tables',
      target: 'layout',
    })

  // Phones.
  const local = (['phone', 'mobile'] as const).find((k) => international(details[k]))
  if (local)
    add({
      id: 'phone',
      level: 'consider',
      title: 'Add your country code',
      detail: `Write your number as ${international(details[local])} so it works from anywhere.`,
      why: 'Someone overseas who taps a number starting with 0 gets a wrong number or nothing.',
      target: 'details',
      fix: {
        label: 'Rewrite it',
        apply: (d) => ({
          ...d,
          details: {
            ...d.details,
            phone: international(d.details.phone) ?? d.details.phone,
            mobile: international(d.details.mobile) ?? d.details.mobile,
          },
        }),
      },
    })

  if (details.website.trim() && !safeUrl(details.website))
    add({
      id: 'website',
      level: 'fix',
      title: 'Check your website address',
      detail: 'It doesn’t look like a link, so it won’t open.',
      why: 'We only turn it into a link when it’s a valid web address.',
      target: 'details',
    })

  if (details.socials.length > 5)
    add({
      id: 'socials',
      level: 'consider',
      title: 'That’s a lot of social links',
      detail: 'Keep the two or three you’d want a client to follow.',
      why: 'Each one competes with your phone number.',
      learn: 'what-to-include',
      target: 'details',
    })
  if (details.legal.length > 400)
    add({
      id: 'legal',
      level: 'consider',
      title: 'Your small print is long',
      detail: 'Cut it to what you’re required to say, or link to the rest.',
      why: 'It repeats under every reply, so a long disclaimer can end up longer than the conversation.',
      learn: 'what-to-include',
      target: 'details',
    })

  const order: Record<Level, number> = { fix: 0, consider: 1, good: 2 }
  return out.sort((a, b) => order[a.level] - order[b.level])
}

/** The signature as a file classic Outlook can use from its Signatures folder. */
export const asFile = (html: string, title: string) =>
  `<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>${escapeHtml(title || 'Signature')}</title>\n</head>\n<body>\n${html}\n</body>\n</html>\n`
