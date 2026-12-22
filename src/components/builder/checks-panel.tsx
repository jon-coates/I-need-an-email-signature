'use client'

import { ArrowRight, Check as Tick, ChevronDown, CircleAlert, CircleHelp, Moon, Wand2 } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import type { Check, Level, Target } from '@/lib/sig/checks'
import { useTips } from './tips'
import type { Edit } from './use-design'

const LEVEL: Record<Level, { icon: typeof Tick; tone: string; name: string }> = {
  fix: { icon: CircleAlert, tone: 'bg-fix-soft text-fix', name: 'Fix' },
  consider: {
    icon: CircleHelp,
    tone: 'bg-consider-soft text-consider',
    name: 'Consider',
  },
  good: { icon: Tick, tone: 'bg-good-soft text-good', name: 'Good' },
}
const GO: Record<Target, string> = {
  details: 'Go to details',
  images: 'Go to images',
  look: 'Go to design',
  layout: 'Go to layout',
}

export function summary(checks: Check[]): string {
  const fix = checks.filter((c) => c.level === 'fix').length
  const consider = checks.filter((c) => c.level === 'consider').length
  if (fix) return `${fix} to fix${consider ? `, ${consider} to consider` : ''}`
  return consider ? `Ready, with ${consider} to consider` : 'Ready to use'
}

interface Props {
  checks: Check[]
  edit: Edit
  onGo: (target: Target) => void
  onDark: () => void
}

export function ChecksPanel({ checks, edit, onGo, onDark }: Props) {
  const level = useTips()
  const shown = level === 'quiet' ? checks.filter((c) => c.level === 'fix') : checks
  return (
    <section aria-label="Checks" className="grid content-start gap-3">
      <div>
        <h2 className="text-lg font-semibold">Checks</h2>
        <p className="text-muted-foreground text-sm" role="status">
          {summary(checks)}
        </p>
      </div>
      <ul className="grid gap-2">
        {shown.map((c) => (
          <CheckItem key={`${c.id}-${level}`} c={c} edit={edit} onGo={onGo} onDark={onDark} />
        ))}
      </ul>
      {level === 'quiet' && shown.length === 0 && <p className="text-muted-foreground text-sm">Nothing needs fixing.</p>}
    </section>
  )
}

function CheckItem({ c, edit, onGo, onDark }: { c: Check } & Omit<Props, 'checks'>) {
  const level = useTips()
  const [open, setOpen] = useState(level === 'deep' && c.level !== 'good')
  const { icon: Icon, tone, name } = LEVEL[c.level]
  const compact = c.level === 'good' && !open
  return (
    <li className="rounded-lg border p-3">
      <div className="flex gap-2.5">
        <span className={`grid size-6 shrink-0 place-items-center rounded-full ${tone}`}>
          <Icon className="size-3.5" aria-label={name} />
        </span>
        <div className="grid min-w-0 flex-1 gap-1">
          <h3 className="pt-0.5 font-sans text-sm leading-snug font-semibold tracking-normal">{c.title}</h3>
          {!compact && <p className="text-muted-foreground text-[0.8125rem] leading-snug">{c.detail}</p>}
          {open && (
            <div className="mt-1 grid gap-2 text-[0.8125rem] leading-snug">
              <p>{c.why}</p>
              {level === 'deep' && c.technical && <p className="bg-muted rounded-md p-2">{c.technical}</p>}
              {c.learn && (
                <Link
                  href={`/learn/${c.learn}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 font-medium underline underline-offset-3"
                >
                  Read more <ArrowRight className="size-3.5" />
                </Link>
              )}
            </div>
          )}
          <div className="mt-1 -ml-2 flex flex-wrap items-center gap-1">
            {c.fix && (
              <Button size="sm" variant="secondary" className="ml-2 h-7 max-w-full px-2.5 text-xs" onClick={() => edit(c.fix!.apply)}>
                <Wand2 className="size-3.5" /> <span className="truncate">{c.fix.label}</span>
              </Button>
            )}
            {!c.fix && c.target && c.level !== 'good' && (
              <Button size="sm" variant="secondary" className="ml-2 h-7 px-2.5 text-xs" onClick={() => onGo(c.target!)}>
                {GO[c.target]}
              </Button>
            )}
            {c.showDark && (
              <Button size="sm" variant="secondary" className="ml-2 h-7 px-2.5 text-xs" onClick={onDark}>
                <Moon className="size-3.5" /> See it
              </Button>
            )}
            {level !== 'quiet' && (
              <Button
                size="sm"
                variant="ghost"
                className="text-muted-foreground h-7 gap-1 px-2 text-xs"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
              >
                {open ? 'Less' : 'Why?'} <ChevronDown className={`size-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
              </Button>
            )}
          </div>
        </div>
      </div>
    </li>
  )
}
