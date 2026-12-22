'use client'

import { cn } from 'cn'
import { Check, ImageOff, Moon, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MailPreview } from '@/components/preview/mail-preview'
import { Toggle } from '@/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { CLIENTS, getClient, type ClientId, type Scenario } from '@/lib/sig/clients'
import { renderHtml } from '@/lib/sig/render'
import { designFrom, SAMPLE } from '@/lib/sig/templates'

const ON = 'bg-background data-[state=on]:bg-foreground data-[state=on]:text-background data-[state=on]:border-foreground'

const sample = (template: string) => renderHtml(designFrom(template, SAMPLE))
/** A signature drawn as one picture, the way it comes out of a design tool. */
const PICTURE =
  '<img src="/samples/picture.png" alt="image001.png" width="480" height="132" style="display:block;width:480px;max-width:100%;height:auto">'

/** The home page hero: the real preview, with real controls. */
export function HeroDemo() {
  const [client, setClient] = useState<ClientId>('gmail')
  const [scenario, setScenario] = useState<Scenario>({
    images: true,
    dark: false,
  })
  const html = useMemo(() => sample('book-me'), [])
  return (
    <div className="bg-canary rounded-2xl p-4 sm:p-7">
      <div className="mb-5 flex flex-wrap justify-between gap-2">
        <ToggleGroup
          type="single"
          value={client}
          onValueChange={(v) => v && setClient(v as ClientId)}
          aria-label="Mail app"
          className="bg-background rounded-lg p-1"
        >
          {(
            [
              ['gmail', 'Gmail'],
              ['gmail-iphone', 'Gmail app'],
              ['outlook-classic', 'Outlook'],
            ] as const
          ).map(([id, label]) => (
            <ToggleGroupItem
              key={id}
              value={id}
              size="sm"
              className="data-[state=on]:bg-foreground data-[state=on]:text-background rounded-md! px-2.5"
            >
              {label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <div className="flex gap-2">
          <Toggle
            variant="outline"
            className={cn(ON, 'h-10 border-transparent')}
            pressed={!scenario.images}
            onPressedChange={(off) => setScenario({ ...scenario, images: !off })}
          >
            <ImageOff /> Images off
          </Toggle>
          <Toggle
            variant="outline"
            className={cn(ON, 'h-10 border-transparent')}
            pressed={scenario.dark}
            onPressedChange={(dark) => setScenario({ ...scenario, dark })}
          >
            <Moon /> Dark
          </Toggle>
        </div>
      </div>
      <div className="flex min-h-[23.5rem] items-center">
        <MailPreview html={html} client={getClient(client)} scenario={scenario} />
      </div>
    </div>
  )
}

const PROBLEMS = [
  {
    id: 'images',
    label: 'Images are off',
    client: 'outlook-classic',
    scenario: { images: false, dark: false },
    bad: 'Everything was in the picture, so there’s no name and no number.',
    good: 'The photo is missing, and everything that matters is still there.',
  },
  {
    id: 'dark',
    label: 'It’s in dark mode',
    client: 'gmail-iphone',
    scenario: { images: true, dark: true },
    bad: 'The app turned the page dark. It can’t recolour a picture, so the text vanished.',
    good: 'Real text gets recoloured along with the page, so it stays readable.',
  },
  {
    id: 'phone',
    label: 'They’re on a phone',
    client: 'iphone',
    scenario: { images: true, dark: false },
    bad: 'The picture shrinks to fit. The number is tiny, and tapping it does nothing.',
    good: 'The text stays the same size, and the number can be tapped to call.',
  },
] as const

/** The same three situations, for a picture of a signature and a built one. */
export function CompareDemo() {
  const [id, setId] = useState<(typeof PROBLEMS)[number]['id']>('images')
  const p = PROBLEMS.find((x) => x.id === id)!
  const good = useMemo(() => sample('side-by-side'), [])
  const sides = [
    { title: 'Made as a picture', html: PICTURE, note: p.bad, ok: false },
    { title: 'Made here', html: good, note: p.good, ok: true },
  ]
  return (
    <div className="grid gap-8">
      <ToggleGroup
        type="single"
        variant="outline"
        value={id}
        onValueChange={(v) => v && setId(v as typeof id)}
        aria-label="Situation"
        className="max-sm:w-full"
      >
        {PROBLEMS.map((x) => (
          <ToggleGroupItem
            key={x.id}
            value={x.id}
            size="lg"
            className={cn(
              ON,
              'px-4 max-sm:flex-1 max-sm:h-auto max-sm:min-h-11 max-sm:min-w-0 max-sm:px-2 max-sm:text-[0.8125rem] max-sm:leading-tight max-sm:whitespace-normal',
            )}
          >
            {x.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="grid items-start gap-8 md:grid-cols-2">
        {sides.map((s) => (
          <figure key={s.title} className="grid min-w-0 gap-4">
            <figcaption className="grid gap-1.5">
              <span className="flex items-center gap-2 font-semibold">
                <span
                  className={cn('grid size-6 place-items-center rounded-full', s.ok ? 'bg-good-soft text-good' : 'bg-fix-soft text-fix')}
                >
                  {s.ok ? <Check className="size-3.5" /> : <X className="size-3.5" />}
                </span>
                {s.title}
              </span>
              <span className="text-muted-foreground text-[0.9375rem] leading-snug md:min-h-11" aria-live="polite">
                {s.note}
              </span>
            </figcaption>
            <MailPreview html={s.html} client={getClient(p.client)} scenario={p.scenario} />
          </figure>
        ))}
      </div>
    </div>
  )
}

/** One template in every app, in dark mode. */
export function DarkDemo() {
  const [dark, setDark] = useState(true)
  const html = useMemo(() => sample('book-me'), [])
  return (
    <div className="not-prose bg-muted grid gap-5 rounded-2xl p-4 sm:p-6">
      <Toggle variant="outline" className={cn(ON, 'justify-self-start')} pressed={dark} onPressedChange={setDark}>
        <Moon /> Dark mode
      </Toggle>
      <div className="grid items-start gap-6 sm:grid-cols-2">
        {CLIENTS.map((c) => (
          <MailPreview key={c.id} html={html} client={c} scenario={{ images: true, dark }} />
        ))}
      </div>
    </div>
  )
}

export function TemplatePreview({ id }: { id: string }) {
  const html = useMemo(() => sample(id), [id])
  return <MailPreview html={html} client={getClient('apple-mail')} scenario={{ images: true, dark: false }} bare />
}
