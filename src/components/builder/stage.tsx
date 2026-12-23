'use client'

import { Code, Copy, LayoutGrid, Mail, Monitor, Smartphone, Volume2, AlignLeft } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { MailPreview } from '@/components/preview/mail-preview'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Segments, ViewBar, ViewSwitch } from '@/components/preview/view-bar'
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select'
import { GMAIL_LIMIT } from '@/lib/sig/checks'
import { CLIENTS, getClient, type ClientId, type Scenario } from '@/lib/sig/clients'
import type { ReadingItem } from '@/lib/sig/render'
import { Listen } from './listen'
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

/** Apple Mail and Gmail on iPhone both recolour in dark mode, so the switch always shows something. */
const SIMPLE = [
  { id: 'apple-mail', name: 'Computer', icon: Monitor },
  { id: 'gmail-iphone', name: 'Phone', icon: Smartphone },
  { id: 'all', name: 'All apps', icon: LayoutGrid },
] as const

const VIEW = 'h-8 px-3 text-[0.8125rem] data-[state=active]:bg-muted data-[state=active]:shadow-none!'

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
  /** Nothing in it is theirs yet. */
  example: boolean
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
        <TabsList aria-label="View" className="bg-background h-11! w-full border p-1.5 sm:w-fit">
          <TabsTrigger value="preview" className={VIEW}>
            <Mail /> Preview
          </TabsTrigger>
          <TabsTrigger value="text" className={VIEW}>
            <AlignLeft className="max-sm:hidden" /> Text only
          </TabsTrigger>
          <TabsTrigger value="reader" className={VIEW}>
            <Volume2 className="max-sm:hidden" /> <span className="hidden sm:inline">Screen reader</span>
            <span className="sm:hidden">Read out</span>
          </TabsTrigger>
          {level === 'deep' && (
            <TabsTrigger value="code" className={VIEW}>
              <Code className="max-sm:hidden" /> HTML
            </TabsTrigger>
          )}
        </TabsList>
      )}

      <TabsContent value="preview" className="grid gap-5">
        <ViewBar className={p.simple ? 'mx-auto max-w-[640px]' : ''}>
          {p.simple ? (
            <Segments
              label="Mail app"
              options={SIMPLE}
              value={view.client as (typeof SIMPLE)[number]['id']}
              onChange={(client) => set({ client })}
              className="max-sm:w-full"
            />
          ) : (
            <Select value={view.client} onValueChange={(v) => set({ client: v as View['client'] })}>
              <SelectTrigger aria-label="Mail app" className="w-52 font-medium shadow-none max-sm:w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <LayoutGrid /> Compare all
                </SelectItem>
                {(['desktop', 'phone'] as const).map((where) => (
                  <SelectGroup key={where}>
                    <SelectLabel>{where === 'desktop' ? 'On a computer' : 'On a phone'}</SelectLabel>
                    {CLIENTS.filter((c) => c.where === where).map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {where === 'desktop' ? <Monitor /> : <Smartphone />} {c.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="flex flex-wrap gap-x-5 px-2" role="group" aria-label="Situations">
            <ViewSwitch label="Hide images" checked={!view.scenario.images} onChange={(off) => scene({ images: !off })} />
            <ViewSwitch label="Dark mode" checked={view.scenario.dark} onChange={(dark) => scene({ dark })} />
            {!p.simple && <ViewSwitch label="In a reply" checked={view.reply} onChange={(reply) => set({ reply })} />}
            {level === 'deep' && <ViewSwitch label="Table outlines" checked={view.xray} onChange={(x) => set({ xray: x })} />}
          </div>
        </ViewBar>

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
        <p className="text-muted-foreground mx-auto max-w-[60ch] text-center text-xs leading-relaxed text-balance">
          {p.example
            ? 'This is an example. Your details replace it as you type. '
            : p.ghosts && 'Faint text is a placeholder and won’t be copied. '}
          These are simulations built from published support data, not the apps themselves. Send yourself a test before you rely on it.
        </p>
      </TabsContent>

      <TabsContent value="text" className="grid gap-3">
        <Hint>Watches, some phones and strict company mail systems show only this. It’s copied along with the designed version.</Hint>
        <pre className="bg-background min-h-40 overflow-x-auto rounded-xl border p-5 text-sm leading-relaxed whitespace-pre-wrap">
          {p.text || 'Add your details to see the text version.'}
        </pre>
      </TabsContent>

      <TabsContent value="reader">
        <Listen items={p.reading} />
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
