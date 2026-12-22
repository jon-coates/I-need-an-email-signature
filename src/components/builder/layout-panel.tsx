'use client'

import { cn } from 'cn'
import {
  AlignCenter,
  AlignLeft,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Columns2,
  Contact,
  Copy,
  GripVertical,
  Image as ImageIcon,
  Minus,
  MoveVertical,
  Plus,
  Share2,
  Trash2,
  Type,
  type LucideIcon,
} from 'lucide-react'
import { createContext, useContext, useState, type DragEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  addColumn,
  applyDrop,
  insertBlock,
  isExtra,
  moveBlock,
  moveRow,
  removeBlock,
  removeColumn,
  removeRow,
  row,
  updateBlock,
  updateColumn,
  updateRow,
  type Drag,
  type Drop,
} from '@/lib/sig/edit'
import { newId, type Block, type Column, type Design, type Layout, type Row } from '@/lib/sig/model'
import { Field } from './field'
import { SLOTS } from './images-panel'
import { Hint } from './tips'
import type { Edit } from './use-design'

type NoId<T> = T extends unknown ? Omit<T, 'id'> : never
const text = (t: string, over = {}): NoId<Block> =>
  ({
    type: 'text',
    text: t,
    step: 0,
    bold: false,
    tone: 'ink',
    ...over,
  }) as NoId<Block>

const PALETTE: { label: string; icon: LucideIcon; make: () => NoId<Block> }[] = [
  {
    label: 'Name',
    icon: Type,
    make: () => text('{name}[ ({pronouns})]', { step: 3, bold: true }),
  },
  {
    label: 'Job title',
    icon: Type,
    make: () => text('{role}[, {company}]', { tone: 'muted' }),
  },
  { label: 'Your own text', icon: Type, make: () => text('Your text') },
  {
    label: 'Small print',
    icon: Type,
    make: () => text('{legal}', { step: -3, tone: 'muted' }),
  },
  {
    label: 'Contact details',
    icon: Contact,
    make: () => ({
      type: 'contact',
      items: ['mobile', 'email', 'website'],
      flow: 'stack',
      labels: 'none',
      tone: 'ink',
    }),
  },
  { label: 'Social links', icon: Share2, make: () => ({ type: 'social' }) },
  {
    label: 'Photo',
    icon: ImageIcon,
    make: () => ({
      type: 'image',
      slot: 'photo',
      width: 84,
      shape: 'square',
    }),
  },
  {
    label: 'Logo',
    icon: ImageIcon,
    make: () => ({
      type: 'image',
      slot: 'logo',
      width: 140,
      shape: 'square',
    }),
  },
  {
    label: 'Banner',
    icon: ImageIcon,
    make: () => ({
      type: 'image',
      slot: 'banner',
      width: 320,
      shape: 'square',
    }),
  },
  {
    label: 'Button',
    icon: CalendarClock,
    make: () => ({ type: 'button', label: 'Book a time with me', link: '' }),
  },
  {
    label: 'Line',
    icon: Minus,
    make: () => ({ type: 'line', tone: 'muted' }),
  },
  {
    label: 'Space',
    icon: MoveVertical,
    make: () => ({ type: 'space', height: 10 }),
  },
]

const TOKENS = [
  ['name', 'Name'],
  ['role', 'Job title'],
  ['company', 'Company'],
  ['pronouns', 'Pronouns'],
  ['email', 'Email'],
  ['phone', 'Office phone'],
  ['mobile', 'Mobile'],
  ['website', 'Website'],
  ['address', 'Address'],
  ['booking', 'Booking link'],
  ['legal', 'Small print'],
] as const

const CONTACT = [
  ['mobile', 'Mobile'],
  ['phone', 'Office phone'],
  ['email', 'Email'],
  ['website', 'Website'],
  ['address', 'Address'],
  ['booking', 'Booking link'],
] as const

function describe(b: Block): { icon: LucideIcon; label: string } {
  const about = kindOf(b)
  return isExtra(b) ? { ...about, label: `${about.label} (when filled in)` } : about
}

function kindOf(b: Block): { icon: LucideIcon; label: string } {
  switch (b.type) {
    case 'text': {
      const plain = b.text.replace(/[[\]]/g, '').replace(/\{(\w+)\}/g, (_, k) => TOKENS.find((t) => t[0] === k)?.[1] ?? k)
      return { icon: Type, label: plain || 'Empty text' }
    }
    case 'contact':
      return { icon: Contact, label: 'Contact details' }
    case 'image':
      return { icon: ImageIcon, label: SLOTS[b.slot].label }
    case 'social':
      return { icon: Share2, label: 'Social links' }
    case 'button':
      return { icon: CalendarClock, label: `Button: ${b.label}` }
    case 'line':
      return { icon: Minus, label: 'Line' }
    case 'space':
      return { icon: MoveVertical, label: 'Space' }
  }
}

interface DragState {
  drag: Drag | null
  over: string
  start: (d: Drag) => void
  hover: (key: string) => void
  drop: (d: Drop) => void
  end: () => void
}
const DragContext = createContext<DragState | null>(null)

/** Anything that can be dropped on. `where` maps the pointer to a drop. */
function DropZone({
  id,
  where,
  className,
  children,
}: {
  id: string
  where: (e: DragEvent<HTMLElement>, drag: Drag) => Drop | null
  className?: string
  children: ReactNode
}) {
  const ctx = useContext(DragContext)!
  const mark = ctx.over.startsWith(`${id}:`) ? ctx.over.slice(id.length + 1) : ''
  return (
    <div
      className={cn('relative', className)}
      onDragOver={(e) => {
        const to = ctx.drag && where(e, ctx.drag)
        if (!to) return
        e.preventDefault()
        e.stopPropagation()
        ctx.hover(`${id}:${to.kind.startsWith('before') ? 'before' : to.kind.startsWith('after') ? 'after' : 'into'}`)
      }}
      onDrop={(e) => {
        const to = ctx.drag && where(e, ctx.drag)
        if (!to) return
        e.preventDefault()
        e.stopPropagation()
        ctx.drop(to)
      }}
    >
      {mark && mark !== 'into' && (
        <span className={cn('bg-ring absolute inset-x-0 z-10 h-0.5 rounded-full', mark === 'before' ? '-top-[3px]' : '-bottom-[3px]')} />
      )}
      {mark === 'into' && <span className="border-ring pointer-events-none absolute inset-0 z-10 rounded-md border-2" />}
      {children}
    </div>
  )
}

const half = (e: DragEvent<HTMLElement>) => {
  const box = e.currentTarget.getBoundingClientRect()
  return e.clientY < box.top + box.height / 2 ? 'before' : 'after'
}

function IconButton({ label, icon: Icon, ...props }: { label: string; icon: LucideIcon } & React.ComponentProps<typeof Button>) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="text-muted-foreground hover:text-foreground size-8"
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon />
    </Button>
  )
}

export function LayoutPanel({
  design,
  edit,
  selected,
  onSelect,
}: {
  design: Design
  edit: Edit
  selected: string | null
  onSelect: (id: string | null) => void
}) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const [over, setOver] = useState('')
  const change = (fn: (l: Layout) => Layout, key = '') => edit((d) => ({ ...d, layout: fn(d.layout) }), key)
  const end = () => {
    setDrag(null)
    setOver('')
  }
  const ctx: DragState = {
    drag,
    over,
    start: setDrag,
    hover: (k) => k !== over && setOver(k),
    drop: (to) => {
      if (drag) change((l) => applyDrop(l, drag, to))
      end()
    },
    end,
  }

  return (
    <DragContext value={ctx}>
      <div className="grid gap-6" onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOver('')}>
        <section className="grid gap-3">
          <h3 className="text-base font-semibold">Add a block</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {PALETTE.map((p) => (
              <button
                key={p.label}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', p.label)
                  setDrag({
                    kind: 'new',
                    block: { ...p.make(), id: newId() } as Block,
                  })
                }}
                onDragEnd={end}
                onClick={() => {
                  const block = { ...p.make(), id: newId() } as Block
                  change((l) => insertBlock(l, block, selected))
                  onSelect(block.id)
                }}
                className="hover:bg-muted focus-visible:ring-ring/50 flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-[0.8125rem] outline-none focus-visible:ring-[3px]"
              >
                <p.icon className="text-muted-foreground size-4 shrink-0" />
                {p.label}
              </button>
            ))}
          </div>
          <Hint>Click to add below the selected block, or drag into place.</Hint>
        </section>

        <section className="grid gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Layout</h3>
            <Button variant="ghost" size="sm" onClick={() => change((l) => [...l, row()])} disabled={design.layout.length >= 12}>
              <Plus /> Row
            </Button>
          </div>
          <Hint>Rows stack. Columns sit side by side, and won’t wrap on a phone, so two is usually the limit.</Hint>
          {design.layout.length === 0 && (
            <p className="text-muted-foreground rounded-lg border border-dashed p-6 text-center text-sm">
              Nothing here yet. Add a block above.
            </p>
          )}
          <ol className="grid gap-3">
            {design.layout.map((r, i) => (
              <li key={r.id}>
                <RowCard r={r} index={i} count={design.layout.length} change={change} selected={selected} onSelect={onSelect} />
              </li>
            ))}
          </ol>
        </section>
      </div>
    </DragContext>
  )
}

type Change = (fn: (l: Layout) => Layout, key?: string) => void

function RowCard({
  r,
  index,
  count,
  change,
  selected,
  onSelect,
}: {
  r: Row
  index: number
  count: number
  change: Change
  selected: string | null
  onSelect: (id: string | null) => void
}) {
  const { start, end } = useContext(DragContext)!
  const several = r.cols.length > 1
  return (
    <DropZone
      id={r.id}
      where={(e, d) => (d.kind === 'row' ? { kind: `${half(e)}-row`, id: r.id } : null)}
      className="bg-muted/60 rounded-lg border"
    >
      <div className="flex items-center gap-0.5 py-1 pr-1 pl-2">
        <span
          draggable
          title="Drag to move this row"
          onDragStart={(e) => {
            e.dataTransfer.setData('text/plain', 'row')
            start({ kind: 'row', id: r.id })
          }}
          onDragEnd={end}
          className="text-muted-foreground flex cursor-grab items-center gap-1.5 text-[0.8125rem] font-medium"
        >
          <GripVertical className="size-4" /> Row {index + 1}
        </span>
        <span className="ml-auto" />
        <IconButton
          label={`Move row ${index + 1} up`}
          icon={ArrowUp}
          disabled={index === 0}
          onClick={() => change((l) => moveRow(l, r.id, -1))}
        />
        <IconButton
          label={`Move row ${index + 1} down`}
          icon={ArrowDown}
          disabled={index === count - 1}
          onClick={() => change((l) => moveRow(l, r.id, 1))}
        />
        <IconButton
          label={`Add a column to row ${index + 1}`}
          icon={Columns2}
          disabled={r.cols.length >= 4}
          onClick={() => change((l) => addColumn(l, r.id))}
        />
        <IconButton label={`Delete row ${index + 1}`} icon={Trash2} onClick={() => change((l) => removeRow(l, r.id))} />
      </div>
      <div className="grid gap-2 px-2 pb-2">
        {r.cols.map((c, ci) => (
          <ColumnCard key={c.id} c={c} index={ci} several={several} change={change} selected={selected} onSelect={onSelect} />
        ))}
        {several && (
          <div className="flex items-center gap-3 px-1 pt-1">
            <Label className="text-muted-foreground shrink-0 text-xs" id={`${r.id}-gap`}>
              Gap {r.gap}px
            </Label>
            <Slider
              aria-labelledby={`${r.id}-gap`}
              min={0}
              max={40}
              step={2}
              value={[r.gap]}
              onValueChange={([gap]) => change((l) => updateRow(l, r.id, { gap }), `gap-${r.id}`)}
            />
          </div>
        )}
      </div>
    </DropZone>
  )
}

function ColumnCard({
  c,
  index,
  several,
  change,
  selected,
  onSelect,
}: {
  c: Column
  index: number
  several: boolean
  change: Change
  selected: string | null
  onSelect: (id: string | null) => void
}) {
  const set = (patch: Partial<Column>) => change((l) => updateColumn(l, c.id, patch))
  return (
    <DropZone
      id={c.id}
      where={(_, d) => (d.kind === 'row' ? null : { kind: 'into-col', id: c.id })}
      className="bg-background rounded-md border p-1.5"
    >
      <div className="flex min-h-8 items-center gap-1">
        <span className="text-muted-foreground pl-1.5 text-xs">{several ? `Column ${index + 1}` : 'Blocks'}</span>
        <span className="ml-auto" />
        {index > 0 && (
          <label className="text-muted-foreground mr-1 flex cursor-pointer items-center gap-1.5 text-xs">
            <Switch checked={c.rule} onCheckedChange={(rule) => set({ rule })} className="scale-75" /> Line
          </label>
        )}
        <IconButton
          label={c.align === 'left' ? 'Centre this column' : 'Align this column left'}
          icon={c.align === 'left' ? AlignLeft : AlignCenter}
          onClick={() => set({ align: c.align === 'left' ? 'center' : 'left' })}
        />
        {several && (
          <>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground h-8 px-2 text-xs"
              onClick={() => set({ valign: c.valign === 'top' ? 'middle' : 'top' })}
              aria-label={`Vertical position: ${c.valign}`}
            >
              {c.valign === 'top' ? 'Top' : 'Middle'}
            </Button>
            <IconButton
              label={`Remove column ${index + 1} and keep its blocks`}
              icon={Trash2}
              onClick={() => change((l) => removeColumn(l, c.id))}
            />
          </>
        )}
      </div>
      <ul className="grid gap-1">
        {c.blocks.map((b) => (
          <BlockItem key={b.id} b={b} on={selected === b.id} change={change} onSelect={onSelect} />
        ))}
        {c.blocks.length === 0 && (
          <li className="text-muted-foreground rounded border border-dashed px-2 py-3 text-center text-xs">Drop a block here</li>
        )}
      </ul>
    </DropZone>
  )
}

function BlockItem({ b, on, change, onSelect }: { b: Block; on: boolean; change: Change; onSelect: (id: string | null) => void }) {
  const { start, end } = useContext(DragContext)!
  const { icon: Icon, label } = describe(b)
  return (
    <li id={`block-${b.id}`} className={cn('rounded-md', on && 'ring-ring ring-2')}>
      <DropZone id={b.id} where={(e, d) => (d.kind === 'row' ? null : { kind: `${half(e)}-block`, id: b.id })}>
        <button
          type="button"
          draggable
          aria-expanded={on}
          onDragStart={(e) => {
            e.stopPropagation()
            e.dataTransfer.setData('text/plain', label)
            start({ kind: 'block', id: b.id })
          }}
          onDragEnd={end}
          onClick={() => onSelect(on ? null : b.id)}
          className="hover:bg-muted focus-visible:ring-ring/50 flex w-full items-center gap-2 rounded-md px-1.5 py-2 text-left text-[0.8125rem] outline-none focus-visible:ring-[3px]"
        >
          <GripVertical className="text-input size-4 shrink-0 cursor-grab" />
          <Icon className="text-muted-foreground size-4 shrink-0" />
          <span className="truncate">{label}</span>
        </button>
      </DropZone>
      {on && (
        <div className="grid gap-4 border-t p-3">
          <BlockSettings b={b} set={(patch, key) => change((l) => updateBlock(l, b.id, patch), key && `${b.id}-${key}`)} />
          <div className="-mx-1 flex border-t pt-2">
            <IconButton label="Move up" icon={ArrowUp} onClick={() => change((l) => moveBlock(l, b.id, -1))} />
            <IconButton label="Move down" icon={ArrowDown} onClick={() => change((l) => moveBlock(l, b.id, 1))} />
            <IconButton
              label="Duplicate"
              icon={Copy}
              onClick={() => {
                const copy = { ...b, id: newId() }
                change((l) => insertBlock(l, copy, b.id))
                onSelect(copy.id)
              }}
            />
            <span className="ml-auto" />
            <IconButton
              label="Delete block"
              icon={Trash2}
              onClick={() => {
                change((l) => removeBlock(l, b.id))
                onSelect(null)
              }}
            />
          </div>
        </div>
      )}
    </li>
  )
}

function Range({
  label,
  value,
  min,
  max,
  step = 1,
  unit = 'px',
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  onChange: (v: number) => void
}) {
  return (
    <div className="grid gap-2.5">
      <div className="flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <Slider aria-label={label} min={min} max={max} step={step} value={[value]} onValueChange={([v]) => onChange(v)} />
    </div>
  )
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: readonly (readonly [T, string])[]
  onChange: (v: T) => void
}) {
  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        className="w-full"
        value={value}
        aria-label={label}
        onValueChange={(v) => v && onChange(v as T)}
      >
        {options.map(([v, name]) => (
          <ToggleGroupItem key={v} value={v} className="flex-1">
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

const TONES = [
  ['ink', 'Main'],
  ['muted', 'Quiet'],
  ['accent', 'Accent'],
] as const

function BlockSettings({ b, set }: { b: Block; set: (patch: Partial<Block>, key?: string) => void }) {
  switch (b.type) {
    case 'text':
      return (
        <>
          <div className="grid gap-2">
            <Field
              label="Text"
              value={b.text}
              maxLength={600}
              onChange={(t) => set({ text: t }, 'text')}
              hint="Words in {curly brackets} fill in from your details. Put [square brackets] around a part that should vanish when its detail is empty."
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="justify-self-start">
                  <Plus /> Insert a detail
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {TOKENS.map(([k, name]) => (
                  <DropdownMenuItem
                    key={k}
                    onSelect={() =>
                      set({
                        text: `${b.text}${b.text && !/\s$/.test(b.text) ? ' ' : ''}{${k}}`,
                      })
                    }
                  >
                    {name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Range label="Size compared with the rest" value={b.step} min={-4} max={12} onChange={(step) => set({ step }, 'step')} />
          <Choice label="Colour" value={b.tone} options={TONES} onChange={(tone) => set({ tone })} />
          <label className="flex cursor-pointer items-center justify-between text-sm font-medium">
            Bold <Switch checked={b.bold} onCheckedChange={(bold) => set({ bold })} />
          </label>
        </>
      )
    case 'contact':
      return (
        <>
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-sm font-medium">Show</legend>
            {CONTACT.map(([k, name]) => (
              <label key={k} className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox
                  checked={b.items.includes(k)}
                  onCheckedChange={(v) =>
                    set({
                      items: v ? [...b.items, k] : b.items.filter((x) => x !== k),
                    })
                  }
                />
                {name}
              </label>
            ))}
          </fieldset>
          <Hint>They appear in the order you tick them.</Hint>
          <Choice
            label="Arrange"
            value={b.flow}
            options={
              [
                ['stack', 'One per line'],
                ['inline', 'In a line'],
              ] as const
            }
            onChange={(flow) => set({ flow })}
          />
          <Choice
            label="Labels"
            value={b.labels}
            options={
              [
                ['none', 'None'],
                ['letter', 'M'],
                ['word', 'Mobile'],
              ] as const
            }
            onChange={(labels) => set({ labels })}
          />
          <Choice label="Colour" value={b.tone} options={TONES} onChange={(tone) => set({ tone })} />
        </>
      )
    case 'image':
      return (
        <>
          <Range
            label="Width"
            value={b.width}
            min={24}
            max={b.slot === 'banner' ? 480 : 240}
            step={2}
            onChange={(width) => set({ width }, 'width')}
          />
          <Choice
            label="Shape"
            value={b.shape}
            options={
              [
                ['square', 'As it is'],
                ['rounded', 'Rounded'],
                ['circle', 'Circle'],
              ] as const
            }
            onChange={(shape) => set({ shape })}
          />
          <Hint>Choose As it is when the shape is already cut into the file.</Hint>
          <Hint>Set the link and description under Images.</Hint>
        </>
      )
    case 'button':
      return (
        <>
          <Field label="Label" value={b.label} maxLength={60} onChange={(label) => set({ label }, 'label')} />
          <Field
            label="Link"
            value={b.link}
            inputMode="url"
            maxLength={1000}
            placeholder="Uses your booking link"
            onChange={(link) => set({ link }, 'link')}
          />
          <Hint deep>It’s a coloured table cell with a link inside, so it still looks like a button with images off.</Hint>
        </>
      )
    case 'line':
      return (
        <Choice
          label="Colour"
          value={b.tone}
          options={
            [
              ['muted', 'Grey'],
              ['accent', 'Accent'],
            ] as const
          }
          onChange={(tone) => set({ tone })}
        />
      )
    case 'space':
      return <Range label="Height" value={b.height} min={2} max={40} onChange={(height) => set({ height }, 'height')} />
    case 'social':
      return <p className="text-muted-foreground text-sm">Add links under Details, and choose the icon style under Design.</p>
  }
}
