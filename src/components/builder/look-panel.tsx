'use client'

import { cn } from 'cn'
import { Check } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MailFrame } from '@/components/preview/mail-frame'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { FONTS, type Design, type FontKey, type Look } from '@/lib/sig/model'
import { contrast, readColour, renderHtml } from '@/lib/sig/render'
import { sampleFrom, switchTemplate, TEMPLATES } from '@/lib/sig/templates'
import { Hint } from './tips'
import type { Edit } from './use-design'

const SWATCHES = [
  ['#1f3fbf', 'Blue'],
  ['#00677f', 'Teal'],
  ['#0b6b53', 'Green'],
  ['#4a6b00', 'Olive'],
  ['#8a5a00', 'Ochre'],
  ['#d14900', 'Orange'],
  ['#b3261e', 'Red'],
  ['#a3195b', 'Pink'],
  ['#5b2a86', 'Purple'],
  ['#1a1a1a', 'Black'],
]

/** A template drawn small, with sample details. */
export function TemplateThumb({ id, className }: { id: string; className?: string }) {
  const html = useMemo(() => renderHtml(sampleFrom(id)), [id])
  return (
    <div className={cn('pointer-events-none overflow-hidden', className)} aria-hidden>
      <div className="w-[200%] origin-top-left scale-50">
        <MailFrame html={html} title="Template preview" />
      </div>
    </div>
  )
}

export function TemplatePicker({ design, edit, tags }: { design: Design; edit: Edit; tags?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {TEMPLATES.map((t) => {
        const on = design.template === t.id
        return (
          <button
            key={t.id}
            type="button"
            aria-pressed={on}
            onClick={() => edit((d) => switchTemplate(d, t.id))}
            className={cn(
              'focus-visible:ring-ring/50 relative grid content-between gap-2 overflow-hidden rounded-lg border p-2.5 text-left outline-none transition-colors focus-visible:ring-[3px]',
              on ? 'border-foreground ring-foreground ring-1' : 'hover:border-input hover:bg-muted/60',
            )}
          >
            <TemplateThumb id={t.id} className={tags ? 'h-[92px]' : 'h-[72px]'} />
            <span className="grid text-[0.8125rem]">
              <span className="font-medium">{t.name}</span>
              {tags && <span className="text-muted-foreground text-xs">{t.tags.join(', ')}</span>}
            </span>
            {on && <Check className="bg-foreground text-background absolute right-2 bottom-2.5 size-4 rounded-full p-0.5" />}
          </button>
        )
      })}
    </div>
  )
}

export function Swatches({ design, edit }: { design: Design; edit: Edit }) {
  return (
    <div className="flex flex-wrap gap-2.5" role="group" aria-label="Accent colours">
      {SWATCHES.map(([hex, name]) => (
        <button
          key={hex}
          type="button"
          aria-label={name}
          title={name}
          aria-pressed={design.look.accent === hex}
          onClick={() => edit((d) => ({ ...d, look: { ...d.look, accent: hex } }))}
          style={{ background: hex }}
          className="focus-visible:ring-ring/50 aria-pressed:ring-foreground size-7 rounded-full outline-none ring-offset-2 focus-visible:ring-[3px] aria-pressed:ring-2"
        />
      ))}
    </div>
  )
}

export function ColourField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  hint?: string
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const id = `colour-${label.replace(/\W/g, '')}`
  const ratio = contrast(value, '#ffffff')
  const wrong = draft !== null && draft.trim() !== '' && !readColour(draft)
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} picker`}
          value={value}
          onChange={(e) => {
            setDraft(null)
            onChange(e.target.value)
          }}
          className="border-input size-9 shrink-0 cursor-pointer rounded-md border bg-transparent p-1"
        />
        <Input
          id={id}
          value={draft ?? value}
          maxLength={24}
          aria-invalid={wrong}
          aria-describedby={`${id}-note`}
          spellCheck={false}
          className="w-28 tabular-nums"
          onChange={(e) => {
            setDraft(e.target.value)
            const colour = readColour(e.target.value)
            // A short code could be the start of a long one, so wait until they leave the field.
            if (colour && e.target.value.trim().replace('#', '').length > 3) onChange(colour)
          }}
          onBlur={() => {
            const colour = draft === null ? null : readColour(draft)
            if (colour && colour !== value) onChange(colour)
            if (!wrong) setDraft(null)
          }}
        />
        <span id={`${id}-note`} className={cn('text-[0.8125rem] leading-snug', !wrong && ratio >= 4.5 ? 'text-good' : 'text-fix')}>
          {wrong ? 'Use a code like #1f3fbf' : ratio >= 4.5 ? 'Easy to read' : 'Too pale for text'}
        </span>
      </div>
      {hint && <Hint>{hint}</Hint>}
      <Hint deep>{ratio.toFixed(1)}:1 on white. WCAG AA asks for 4.5:1.</Hint>
    </div>
  )
}

export function LookPanel({ design, edit }: { design: Design; edit: Edit }) {
  const { look } = design
  const set = (patch: Partial<Look>, key = '') => edit((d) => ({ ...d, look: { ...d.look, ...patch } }), key)
  return (
    <div className="grid gap-7">
      <section className="grid gap-3">
        <h3 className="text-base font-semibold">Template</h3>
        <Hint>Switching keeps your details. It replaces any layout changes, and you can undo it.</Hint>
        <TemplatePicker design={design} edit={edit} />
      </section>

      <section className="grid gap-4">
        <h3 className="text-base font-semibold">Colour</h3>
        <Swatches design={design} edit={edit} />
        <ColourField label="Accent" value={look.accent} onChange={(accent) => set({ accent }, 'accent')} />
        <ColourField label="Main text" value={look.ink} onChange={(ink) => set({ ink }, 'ink')} />
        <ColourField label="Quiet text" value={look.muted} onChange={(muted) => set({ muted }, 'muted')} />
      </section>

      <section className="grid gap-4">
        <h3 className="text-base font-semibold">Text</h3>
        <div className="grid gap-1.5">
          <Label htmlFor="font">Font</Label>
          <Select value={look.font} onValueChange={(v) => set({ font: v as FontKey })}>
            <SelectTrigger id="font" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(FONTS).map(([key, f]) => (
                <SelectItem key={key} value={key} style={{ fontFamily: f.stack }}>
                  {f.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Hint>
            These come with nearly every computer. Your brand font would only show for people who have it installed.{' '}
            <a href="/learn/fonts" target="_blank" className="underline underline-offset-2">
              More about fonts
            </a>
          </Hint>
          <Hint deep>@font-face needs a style block, and signatures can’t carry one.</Hint>
        </div>
        <div className="grid gap-2.5">
          <div className="flex justify-between text-sm">
            <Label id="size-label">Size</Label>
            <span className="text-muted-foreground tabular-nums">{look.size}px</span>
          </div>
          <Slider
            aria-labelledby="size-label"
            min={11}
            max={18}
            step={1}
            value={[look.size]}
            onValueChange={([size]) => set({ size }, 'size')}
          />
        </div>
      </section>

      <section className="grid gap-3">
        <h3 className="text-base font-semibold">Social icons</h3>
        <ToggleGroup
          type="single"
          variant="outline"
          value={look.icons}
          onValueChange={(v) => v && set({ icons: v as Look['icons'] })}
          aria-label="Icon style"
          className="w-full"
        >
          {(['dark', 'grey', 'brand', 'text'] as const).map((s) => (
            <ToggleGroupItem key={s} value={s} className="h-10 flex-1 gap-1.5 px-2">
              {s === 'text' ? (
                'Text'
              ) : (
                <img
                  src={`/icons/${s}/linkedin.png`}
                  alt={{ dark: 'Dark', grey: 'Grey', brand: 'Brand colours' }[s]}
                  width={20}
                  height={20}
                />
              )}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Hint>Text links always show up, even with images off.</Hint>
      </section>
    </div>
  )
}
