'use client'

import { cn } from 'cn'
import { ArrowLeft, ArrowRight, Check, Copy, ImageIcon, Moon, PartyPopper, Wand2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import type { Check as SigCheck, Target } from '@/lib/sig/checks'
import { needs, removeSlot } from '@/lib/sig/edit'
import type { Probe } from '@/lib/sig/image-url'
import { safeUrl, type Design, type DetailKey, type ImageSlot, type SigImage } from '@/lib/sig/model'
import { isCustom } from '@/lib/sig/templates'
import { SocialLinks } from './details-panel'
import { Field } from './field'
import { ImageStatus, SLOTS } from './images-panel'
import { ColourField, Swatches, TemplatePicker } from './look-panel'
import type { Edit } from './use-design'

export type Step = 0 | 1 | 2
export const STEPS = ['Template', 'Details', 'Copy'] as const

interface Props {
  design: Design
  edit: Edit
  step: Step
  setStep: (step: Step) => void
  probes: Partial<Record<ImageSlot, Probe>>
  checks: SigCheck[]
  /** False until there's something of their own to copy. */
  ready: boolean
  onHelp: (slot: ImageSlot) => void
  onCopy: () => void
  onGo: (target: Target) => void
  onDark: () => void
}

/** Pick, fill in, copy. Everything else is in the advanced editor. */
export function SimplePanel(p: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const first = useRef(true)
  const [picked, setPicked] = useState(false)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    heading.current?.focus({ preventScroll: true })
    heading.current?.closest('[data-scroll]')?.scrollTo({ top: 0 })
  }, [p.step])
  const title = ['Pick a colour and template', 'Add your details', 'Copy your signature'][p.step]

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ol className="flex shrink-0 gap-1 border-b p-3" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <button
              type="button"
              aria-current={p.step === i ? 'step' : undefined}
              onClick={() => p.setStep(i as Step)}
              className={cn(
                'focus-visible:ring-ring/50 flex h-9 w-full items-center justify-center gap-2 rounded-md text-sm outline-none focus-visible:ring-[3px]',
                p.step === i ? 'bg-muted font-semibold' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'grid size-5 place-items-center rounded-full text-xs font-semibold',
                  p.step === i ? 'bg-canary text-foreground' : i < p.step ? 'bg-good-soft text-good' : 'bg-muted',
                )}
              >
                {i < p.step ? <Check className="size-3" /> : i + 1}
              </span>
              {s}
            </button>
          </li>
        ))}
      </ol>
      <div className="min-h-0 flex-1 overflow-y-auto p-5 max-md:pb-28" data-scroll>
        <h2 ref={heading} tabIndex={-1} className="mb-4 text-xl font-semibold outline-none">
          {title}
        </h2>
        {p.step === 0 && <Pick {...p} picked={picked} onPicked={() => setPicked(true)} />}
        {p.step === 1 && <Fill {...p} />}
        {p.step === 2 && <Finish {...p} />}
      </div>
      {p.step < 2 && (
        <div className="flex shrink-0 justify-between gap-2 border-t p-3 max-md:hidden">
          <StepButtons step={p.step} setStep={p.setStep} />
        </div>
      )}
    </div>
  )
}

export function StepButtons({ step, setStep }: Pick<Props, 'step' | 'setStep'>) {
  return (
    <>
      {step > 0 && (
        <Button variant="ghost" onClick={() => setStep((step - 1) as Step)}>
          <ArrowLeft /> Back
        </Button>
      )}
      {step < 2 && (
        <Button className="ml-auto max-md:flex-1" onClick={() => setStep((step + 1) as Step)}>
          {step === 0 ? 'Next: add your details' : 'Next: copy it'} <ArrowRight />
        </Button>
      )}
    </>
  )
}

function Pick({ design, edit, picked, onPicked }: Props & { picked: boolean; onPicked: () => void }) {
  const colour: Edit = (change, key) => {
    onPicked()
    edit(change, key)
  }
  return (
    <div className="grid gap-7">
      <section className="grid gap-3">
        <h3 className="text-base font-semibold">Colour</h3>
        <Swatches design={design} edit={colour} />
        <ColourField
          label="Or use your own"
          value={design.look.accent}
          onChange={(accent) => colour((d) => ({ ...d, look: { ...d.look, accent } }), 'accent')}
          hint="Paste your brand colour’s code, or click the square to choose one."
        />
      </section>
      <section className="grid gap-3">
        <h3 className="text-base font-semibold">Template</h3>
        {isCustom(design) && (
          <p className="bg-canary-soft rounded-lg p-3 text-sm leading-snug">
            You’ve changed this layout. Choosing a template replaces it, and Undo brings it back.
          </p>
        )}
        <TemplatePicker design={design} edit={edit} tags picked={picked} />
      </section>
    </div>
  )
}

const FIELDS: Record<DetailKey, Omit<React.ComponentProps<typeof Field>, 'value' | 'onChange' | 'name'>> = {
  name: { label: 'Name', autoComplete: 'name', maxLength: 120 },
  role: { label: 'Job title', autoComplete: 'organization-title', maxLength: 160 },
  company: { label: 'Company', autoComplete: 'organization', maxLength: 120 },
  mobile: {
    label: 'Mobile',
    type: 'tel',
    autoComplete: 'tel',
    maxLength: 60,
    hint: 'Start with your country code, like +61, so it can be tapped from anywhere.',
  },
  phone: { label: 'Office phone', type: 'tel', maxLength: 60 },
  email: { label: 'Email', type: 'email', autoComplete: 'email', maxLength: 200 },
  website: { label: 'Website', inputMode: 'url', maxLength: 300, placeholder: 'example.com' },
  booking: {
    label: 'Booking link',
    inputMode: 'url',
    maxLength: 500,
    hint: 'Where the button goes. Copy it from Calendly, Google Calendar or Microsoft Bookings.',
  },
  address: { label: 'Address', maxLength: 240 },
  pronouns: { label: 'Pronouns', maxLength: 40, hint: 'Shown in brackets after your name.' },
  legal: {
    label: 'Small print',
    long: true,
    maxLength: 1200,
    hint: 'Your ABN, or a disclaimer if you’re required to have one. Keep it short.',
  },
}
const MAIN: DetailKey[] = ['name', 'role', 'company', 'mobile', 'phone', 'email', 'website', 'booking', 'address']
const LINKS: DetailKey[] = ['website', 'booking']

function Fill({ design, edit, probes, onHelp }: Props) {
  const d = design.details
  const { keys, socials, slots, extras } = needs(design)
  const field = (key: DetailKey) => (
    <Field
      key={key}
      name={key}
      {...FIELDS[key]}
      value={d[key]}
      onChange={(value) => edit((x) => ({ ...x, details: { ...x.details, [key]: value } }), `d-${key}`)}
      error={LINKS.includes(key) && d[key].trim() && !safeUrl(d[key]) ? 'This isn’t a web address yet.' : undefined}
    />
  )
  const optional = [
    extras.social && {
      id: 'social',
      title: 'Social links',
      on: d.socials.some((s) => s.url.trim()),
      body: <SocialLinks design={design} edit={edit} />,
    },
    extras.booking && { id: 'booking', title: 'Booking button', on: d.booking.trim() !== '', body: field('booking') },
    extras.banner && {
      id: 'banner',
      title: 'Banner',
      on: d.images.banner.src !== '',
      body: <ImageField slot="banner" extra design={design} edit={edit} probes={probes} onHelp={onHelp} />,
    },
    keys.has('pronouns') && { id: 'pronouns', title: 'Pronouns', on: d.pronouns.trim() !== '', body: field('pronouns') },
    keys.has('legal') && { id: 'legal', title: 'Small print', on: d.legal.trim() !== '', body: field('legal') },
  ].filter((x) => x !== false)
  return (
    <div className="grid gap-7">
      <div className="grid gap-4">
        <p className="text-muted-foreground -mt-2 text-sm leading-snug">Anything you leave empty is left out.</p>
        {MAIN.filter((k) => keys.has(k)).map(field)}
      </div>

      {slots.map((slot) => (
        <section key={slot} className="grid gap-3 border-t pt-5" data-field={slot}>
          <h3 className="text-base font-semibold">{SLOTS[slot].label}</h3>
          <ImageField slot={slot} design={design} edit={edit} probes={probes} onHelp={onHelp} />
        </section>
      ))}

      {socials && (
        <section className="grid gap-3 border-t pt-5" data-field="social">
          <h3 className="text-base font-semibold">Social links</h3>
          <SocialLinks design={design} edit={edit} />
        </section>
      )}

      {optional.length > 0 && (
        <section className="border-t pt-5">
          <h3 className="text-base font-semibold">Extras</h3>
          <p className="text-muted-foreground mt-1 mb-2 text-sm leading-snug">Each one only shows up once you fill it in.</p>
          <Accordion type="multiple" defaultValue={optional.filter((x) => x.on).map((x) => x.id)}>
            {optional.map((x) => (
              <AccordionItem key={x.id} value={x.id}>
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    {x.title}
                    {x.on && <span className="bg-good-soft text-good rounded-full px-2 py-0.5 text-xs font-medium">Added</span>}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="grid gap-3 px-0.5 pt-1 pb-6" data-field={x.id}>
                  {x.body}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      )}
    </div>
  )
}

function ImageField({
  slot,
  design,
  edit,
  probes,
  onHelp,
  extra,
}: { slot: ImageSlot; extra?: boolean } & Pick<Props, 'design' | 'edit' | 'probes' | 'onHelp'>) {
  const image = design.details.images[slot]
  const set = (patch: Partial<SigImage>, key = '') =>
    edit(
      (x) => ({ ...x, details: { ...x.details, images: { ...x.details.images, [slot]: { ...x.details.images[slot], ...patch } } } }),
      key,
    )
  if (!image.src)
    return (
      <>
        <p className="text-muted-foreground text-sm leading-snug">
          It needs to be on the web so other people can see it. We’ll take you through it.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => onHelp(slot)}>
            <ImageIcon /> Add a {slot}
          </Button>
          {!extra && (
            <Button variant="ghost" size="sm" onClick={() => edit((x) => ({ ...x, layout: removeSlot(x.layout, slot) }))}>
              I don’t want a {slot}
            </Button>
          )}
        </div>
      </>
    )
  return (
    <>
      <div className="flex items-center gap-4">
        <img
          src={safeUrl(image.src) || image.src}
          alt=""
          referrerPolicy="no-referrer"
          className="bg-muted max-h-16 max-w-32 rounded-md object-contain"
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => onHelp(slot)}>
            Change
          </Button>
          <Button variant="ghost" size="sm" onClick={() => set({ src: '', alt: '', link: '', w: 0, h: 0 })}>
            Remove
          </Button>
        </div>
      </div>
      <ImageStatus src={image.src} probe={probes[slot]} />
      {slot === 'banner' && (
        <>
          <Field
            label="Words on the banner"
            value={image.alt}
            maxLength={200}
            hint="People who have images off see this instead."
            onChange={(alt) => set({ alt }, 'a-banner')}
          />
          <Field
            label="Where it goes when clicked"
            value={image.link}
            inputMode="url"
            maxLength={1000}
            placeholder="example.com/event"
            error={image.link.trim() && !safeUrl(image.link) ? 'This isn’t a web address yet.' : undefined}
            onChange={(link) => set({ link }, 'l-banner')}
          />
        </>
      )}
    </>
  )
}

const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']

function Finish({ checks, edit, ready, onCopy, onGo, onDark, setStep }: Props) {
  if (!ready)
    return (
      <div className="grid gap-4">
        <p className="leading-relaxed">There’s nothing to copy yet. The signature in the preview is only an example.</p>
        <Button className="justify-self-start" onClick={() => setStep(1)}>
          <ArrowLeft /> Add your details
        </Button>
      </div>
    )
  const fixes = checks.filter((c) => c.level === 'fix')
  const ideas = checks.filter((c) => c.level === 'consider' && (c.fix || c.showDark))
  return (
    <div className="grid gap-6">
      {fixes.length === 0 ? (
        <p className="bg-good-soft text-good flex items-center gap-2.5 rounded-lg p-4 font-medium" role="status">
          <PartyPopper className="size-5 shrink-0" /> It’s ready to use.
        </p>
      ) : (
        <section className="grid gap-3" aria-label="Fix first">
          <p className="leading-snug" role="status">
            {fixes.length === 1
              ? 'There’s one thing to fix first.'
              : `There are ${WORDS[fixes.length] ?? fixes.length} things to fix first.`}
          </p>
          <ul className="grid gap-2">
            {fixes.map((c) => (
              <Item key={c.id} c={c} edit={edit} onGo={onGo} onDark={onDark} tone="border-fix/40 bg-fix-soft" />
            ))}
          </ul>
        </section>
      )}
      <div className="grid gap-2.5">
        <Button size="lg" variant={fixes.length ? 'outline' : 'default'} className="h-12 text-base" onClick={onCopy}>
          <Copy /> {fixes.length ? 'Copy it anyway' : 'Copy signature'}
        </Button>
        <p className="text-muted-foreground text-center text-sm">Then we’ll show you where to paste it.</p>
      </div>
      {ideas.length > 0 && (
        <section className="grid gap-3 border-t pt-5">
          <h3 className="text-base font-semibold">You could also</h3>
          <ul className="grid gap-2">
            {ideas.map((c) => (
              <Item key={c.id} c={c} edit={edit} onGo={onGo} onDark={onDark} />
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Item({ c, edit, onGo, onDark, tone }: { c: SigCheck; tone?: string } & Pick<Props, 'edit' | 'onGo' | 'onDark'>) {
  return (
    <li className={cn('grid gap-1.5 rounded-lg border p-3.5 text-sm leading-snug', tone)}>
      <h4 className="font-sans font-semibold tracking-normal">{c.title}</h4>
      <p>{c.detail}</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {c.fix ? (
          <Button size="sm" variant="outline" className="max-w-full" onClick={() => edit(c.fix!.apply)}>
            <Wand2 /> <span className="truncate">{c.fix.label}</span>
          </Button>
        ) : (
          c.target && (
            <Button size="sm" variant="outline" onClick={() => onGo(c.target!)}>
              Take me there
            </Button>
          )
        )}
        {c.showDark && (
          <Button size="sm" variant="outline" onClick={onDark}>
            <Moon /> See it
          </Button>
        )}
      </div>
    </li>
  )
}
