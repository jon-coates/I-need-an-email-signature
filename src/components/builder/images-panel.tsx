'use client'

import { CircleCheck, CircleX, ImageIcon, LoaderCircle, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { insertBlock, needs, usesSlot } from '@/lib/sig/edit'
import { assessImageUrl, type Probe } from '@/lib/sig/image-url'
import { IMAGE_SLOTS, newId, safeUrl, type Design, type ImageSlot, type SigImage } from '@/lib/sig/model'
import { Field } from './field'
import { Hint } from './tips'
import type { Edit } from './use-design'

export const SLOTS: Record<ImageSlot, { label: string; alt: string; altHint: string; width: number }> = {
  photo: {
    label: 'Photo of you',
    alt: 'Your name',
    altHint: 'Just your name. A screen reader already says it’s an image.',
    width: 84,
  },
  logo: {
    label: 'Logo',
    alt: 'Your company name',
    altHint: 'The company name, without the word “logo”.',
    width: 140,
  },
  banner: {
    label: 'Banner',
    alt: 'Everything the banner says',
    altHint: 'Repeat every word on the banner. With images off, this is all people get.',
    width: 320,
  },
}

interface Props {
  design: Design
  edit: Edit
  probes: Partial<Record<ImageSlot, Probe>>
  onHelp: (slot: ImageSlot) => void
}

export function ImageStatus({ src, probe }: { src: string; probe?: Probe }) {
  if (!src) return null
  const verdict = assessImageUrl(src)
  const [Icon, tone, text] = !verdict.ok
    ? [CircleX, 'text-fix', verdict.problem]
    : !probe || probe.state === 'loading'
      ? [LoaderCircle, 'text-muted-foreground', 'Checking the link…']
      : probe.state === 'failed'
        ? [CircleX, 'text-fix', 'This link didn’t load an image.']
        : [
            CircleCheck,
            'text-good',
            `Loads fine. ${probe.w} × ${probe.h}${probe.bytes ? `, ${Math.max(1, Math.round(probe.bytes / 1024))} KB` : ''}`,
          ]
  return (
    <div role="status" className={`flex items-start gap-1.5 text-[0.8125rem] leading-snug ${tone}`}>
      <Icon className={`mt-px size-4 shrink-0 ${Icon === LoaderCircle ? 'animate-spin' : ''}`} />
      <span>
        {text}
        {!verdict.ok && <span className="text-muted-foreground block">{verdict.why}</span>}
      </span>
    </div>
  )
}

export function ImagesPanel({ design, edit, probes, onHelp }: Props) {
  const set = (slot: ImageSlot, patch: Partial<SigImage>, key: string) =>
    edit(
      (d) => ({
        ...d,
        details: {
          ...d.details,
          images: {
            ...d.details.images,
            [slot]: { ...d.details.images[slot], ...patch },
          },
        },
      }),
      key,
    )
  const used = IMAGE_SLOTS.filter((s) => usesSlot(design, s))
  const optional = used.filter((s) => !needs(design).slots.includes(s))
  const unused = IMAGE_SLOTS.filter((s) => !used.includes(s))

  return (
    <div className="grid gap-6">
      <div className="bg-canary-soft grid gap-3 rounded-lg p-4">
        <p className="text-sm leading-snug">
          Images in email are links, not attachments. Yours needs to live at a public web address first.
        </p>
        <Button size="sm" className="justify-self-start" onClick={() => onHelp(used[0] ?? 'photo')}>
          <Sparkles /> Help me with an image
        </Button>
      </div>
      {used.map((slot) => {
        const image = design.details.images[slot]
        return (
          <section key={slot} className="grid gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">{SLOTS[slot].label}</h3>
              <Button variant="ghost" size="sm" onClick={() => onHelp(slot)}>
                <ImageIcon /> Prepare one
              </Button>
            </div>
            {optional.includes(slot) && !image.src && <Hint>Optional. It only shows once you add one.</Hint>}
            <div className="grid gap-1.5">
              <Field
                label="Image link"
                value={image.src}
                inputMode="url"
                maxLength={1000}
                placeholder="https://example.com/image.png"
                onChange={(src) => set(slot, { src, w: 0, h: 0 }, `i-${slot}`)}
              />
              <ImageStatus src={image.src} probe={probes[slot]} />
            </div>
            <Field
              label="Description"
              value={image.alt}
              maxLength={200}
              placeholder={SLOTS[slot].alt}
              onChange={(alt) => set(slot, { alt }, `a-${slot}`)}
              hint={SLOTS[slot].altHint}
            />
            <Field
              label="Opens when clicked"
              value={image.link}
              inputMode="url"
              maxLength={1000}
              placeholder="Optional web address"
              error={image.link.trim() && !safeUrl(image.link) ? 'This isn’t a web address yet.' : undefined}
              onChange={(link) => set(slot, { link }, `l-${slot}`)}
            />
          </section>
        )
      })}
      {unused.length > 0 && (
        <section className="grid gap-2 border-t pt-5">
          <h3 className="text-sm font-semibold">Add an image to the layout</h3>
          <Hint>You don’t need one. A signature with no images can’t break.</Hint>
          <div className="flex flex-wrap gap-2">
            {unused.map((slot) => (
              <Button
                key={slot}
                variant="outline"
                size="sm"
                onClick={() =>
                  edit((d) => ({
                    ...d,
                    layout: insertBlock(
                      d.layout,
                      {
                        id: newId(),
                        type: 'image',
                        slot,
                        width: SLOTS[slot].width,
                        shape: 'square',
                      },
                      null,
                    ),
                  }))
                }
              >
                {SLOTS[slot].label}
              </Button>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
