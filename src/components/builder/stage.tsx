'use client'

import { cn } from 'cn'
import {
  Code,
  Copy,
  ImageOff,
  LayoutGrid,
  Link2,
  Mail,
  Monitor,
  Moon,
  Reply,
  ScanLine,
  Smartphone,
  TriangleAlert,
  Volume2,
  AlignLeft,
  Type,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { MailPreview } from '@/components/preview/mail-preview'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Toggle } from '@/components/ui/toggle'
import { GMAIL_LIMIT } from '@/lib/sig/checks'
import { CLIENTS, getClient, type ClientId, type Scenario } from '@/lib/sig/clients'
import type { ReadingItem } from '@/lib/sig/render'
import { Hint, useTips } from './tips'

export interface View {
  client: ClientId | 'all'
  scenario: Scenario
  reply: boolean
  xray: boolean
}
export const FIRST_VIEW: View = {
  client: 'gmail',
  scenario: { images: true, dark: false },
  reply: false,
  xray: false,
}

const TOGGLE = 'bg-background data-[state=on]:bg-canary-soft data-[state=on]:border-foreground data-[state=on]:text-foreground'

const EVERY: { id: View['client']; name: string; where: 'desktop' | 'phone' | 'all' }[] = [
  { id: 'all', name: 'Compare all', where: 'all' },
  ...CLIENTS,
]
/** Apple Mail and Gmail on iPhone both recolour in dark mode, so the switch always shows something. */
const SIMPLE: typeof EVERY = [
  { id: 'apple-mail', name: 'On a computer', where: 'desktop' },
  { id: 'gmail-iphone', name: 'On a phone', where: 'phone' },
  { id: 'all', name: 'In every app', where: 'all' },
]

export const SIMPLE_VIEW: View = { ...FIRST_VIEW, client: 'apple-mail' }

interface Props {
  /** With placeholders and click targets. */
  previewHtml: string
  /** What gets copied. */
  exportHtml: string
  text: string
  reading: ReadingItem[]
  sender: string
  ghosts: boolean
  /** Fewer apps to choose from, and only the preview. */
  simple: boolean
  selected: string | null
  onPick: (id: string) => void
  view: View
  setView: (v: View) => void
}

export function Stage(p: Props) {
  const { view, setView } = p
  const level = useTips()
  const client = view.client === 'all' ? null : getClient(view.client)
  const set = (patch: Partial<View>) => setView({ ...view, ...patch })
  const scene = (patch: Partial<Scenario>) => set({ scenario: { ...view.scenario, ...patch } })
  const xray = level === 'deep' && view.xray

  return (
    <Tabs defaultValue="preview" className="gap-5">
      {!p.simple && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <TabsList aria-label="View">
            <TabsTrigger value="preview">
              <Mail /> Preview
            </TabsTrigger>
            <TabsTrigger value="text">
              <AlignLeft /> Text only
            </TabsTrigger>
            <TabsTrigger value="reader">
              <Volume2 /> <span className="hidden sm:inline">Screen reader</span>
              <span className="sm:hidden">Read out</span>
            </TabsTrigger>
            {level === 'deep' && (
              <TabsTrigger value="code">
                <Code /> HTML
              </TabsTrigger>
            )}
          </TabsList>
        </div>
      )}

      <TabsContent value="preview" className="grid gap-5">
        <div className={cn('grid gap-3', p.simple && 'justify-items-center')}>
          <div
            className="-mx-1 flex gap-1.5 overflow-x-auto px-1 py-1 [scrollbar-width:none] md:flex-wrap"
            role="radiogroup"
            aria-label="Mail app"
          >
            {(p.simple ? SIMPLE : EVERY).map((c) => {
              const Icon = c.where === 'all' ? LayoutGrid : c.where === 'phone' ? Smartphone : Monitor
              const on = view.client === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => set({ client: c.id })}
                  className={cn(
                    'focus-visible:ring-ring/50 flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-medium whitespace-nowrap outline-none focus-visible:ring-[3px]',
                    on ? 'bg-foreground text-background border-foreground' : 'bg-background hover:border-input',
                  )}
                >
                  <Icon className="size-3.5" /> {c.name}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Situations">
            <Toggle
              variant="outline"
              size="sm"
              className={TOGGLE}
              pressed={!view.scenario.images}
              onPressedChange={(off) => scene({ images: !off })}
            >
              <ImageOff /> Images off
            </Toggle>
            <Toggle variant="outline" size="sm" className={TOGGLE} pressed={view.scenario.dark} onPressedChange={(dark) => scene({ dark })}>
              <Moon /> Dark mode
            </Toggle>
            {!p.simple && (
              <Toggle variant="outline" size="sm" className={TOGGLE} pressed={view.reply} onPressedChange={(reply) => set({ reply })}>
                <Reply /> In a reply
              </Toggle>
            )}
            {level === 'deep' && (
              <Toggle variant="outline" size="sm" className={TOGGLE} pressed={view.xray} onPressedChange={(x) => set({ xray: x })}>
                <ScanLine /> Table outlines
              </Toggle>
            )}
          </div>
        </div>

        {client ? (
          <div className="grid gap-3">
            <div className="mx-auto w-full max-w-[640px]">
              <MailPreview
                html={p.previewHtml}
                client={client}
                scenario={view.scenario}
                reply={view.reply}
                sender={p.sender}
                xray={xray}
                selected={p.selected}
                onPick={p.onPick}
              />
            </div>
            {!p.simple && level !== 'quiet' && (
              <p className="text-muted-foreground mx-auto max-w-[56ch] text-center text-sm">
                {view.scenario.dark ? client.darkNote : client.note}
              </p>
            )}
          </div>
        ) : (
          <div className="grid items-start gap-x-6 gap-y-7 md:grid-cols-2">
            {CLIENTS.map((c) => (
              <figure key={c.id} className="grid min-w-0 gap-2">
                <MailPreview
                  html={p.previewHtml}
                  client={c}
                  scenario={view.scenario}
                  reply={view.reply}
                  sender={p.sender}
                  xray={xray}
                  className="order-1"
                />
                {level !== 'quiet' && (
                  <figcaption className="text-muted-foreground order-2 text-[0.8125rem] leading-snug">
                    {view.scenario.dark ? c.darkNote : c.note}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        )}
        <p className="text-muted-foreground mx-auto max-w-[60ch] text-center text-xs leading-relaxed">
          {p.ghosts && 'Faint text is a placeholder and won’t be copied. '}
          These are simulations built from published support data, not the apps themselves. Send yourself a test before you rely on it.
        </p>
      </TabsContent>

      <TabsContent value="text" className="grid gap-3">
        <Hint>Watches, some phones and strict company mail systems show only this. It’s copied along with the designed version.</Hint>
        <pre className="bg-background min-h-40 overflow-x-auto rounded-xl border p-5 text-sm leading-relaxed whitespace-pre-wrap">
          {p.text || 'Add your details to see the text version.'}
        </pre>
      </TabsContent>

      <TabsContent value="reader" className="grid gap-3">
        <Hint>What someone hears, in order. Anything marked in red tells them nothing.</Hint>
        <ol className="bg-background divide-y rounded-xl border">
          {p.reading.map((r, i) => {
            const Icon = r.kind === 'link' ? Link2 : r.kind === 'image' ? Monitor : r.kind === 'missing' ? TriangleAlert : Type
            return (
              <li key={i} className={cn('flex items-baseline gap-3 px-5 py-3 text-sm', r.kind === 'missing' && 'text-fix')}>
                <Icon className="size-4 shrink-0 translate-y-0.5 opacity-60" aria-hidden />
                <span>
                  {r.text}
                  {r.kind !== 'text' && r.kind !== 'missing' && <span className="text-muted-foreground">, {r.kind}</span>}
                </span>
              </li>
            )
          })}
          {p.reading.length === 0 && <li className="text-muted-foreground px-5 py-3 text-sm">Add your details to hear the signature.</li>}
        </ol>
      </TabsContent>

      <TabsContent value="code" className="grid gap-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm">
            {p.exportHtml.length.toLocaleString('en-AU')} of Gmail’s {GMAIL_LIMIT.toLocaleString('en-AU')} characters
          </p>
          <CopyCode html={p.exportHtml} />
        </div>
        <Hint>
          Tables and inline styles only. Compose boxes throw away style blocks, classic Outlook ignores padding outside table cells, and
          images need width and height attributes to size properly.
        </Hint>
        <pre className="bg-foreground text-background max-h-[32rem] overflow-auto rounded-xl p-5 font-mono text-xs leading-relaxed whitespace-pre-wrap">
          {pretty(p.exportHtml) || 'Add your details to see the code.'}
        </pre>
      </TabsContent>
    </Tabs>
  )
}

function CopyCode({ html }: { html: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={!html || busy}
      onClick={async () => {
        setBusy(true)
        try {
          await navigator.clipboard.writeText(html)
          toast.success('Code copied')
        } catch {
          toast.error('Your browser blocked copying. Select the code and copy it yourself.')
        }
        setBusy(false)
      }}
    >
      <Copy /> Copy code
    </Button>
  )
}

/** Indents for reading. The copied code stays on one line, to save characters. */
export function pretty(html: string): string {
  let depth = 0
  return html
    .replace(/(<\/?(?:table|tr|td)\b[^>]*>)/g, '\n$1\n')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => {
      if (/^<\/(table|tr|td)/.test(l)) depth -= 1
      const out = '  '.repeat(Math.max(0, depth)) + l
      if (/^<(table|tr|td)\b/.test(l)) depth += 1
      return out
    })
    .join('\n')
}
