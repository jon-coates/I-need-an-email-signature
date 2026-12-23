'use client'

import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { useId } from 'react'
import { Mark } from '@/components/site/logo'
import { SITE } from '@/lib/site'
import { TemplateThumb } from './look-panel'

const BLOCKS = ['Name', 'Job title, Company', 'Contact details', 'Social links']

/** The first thing someone sees when they arrive with nothing chosen yet. */
export function Start({ ready, onPick }: { ready: boolean; onPick: (mode: 'simple' | 'advanced') => void }) {
  return (
    <div className="flex min-h-dvh flex-col" data-ready={ready}>
      <header className="flex h-14 shrink-0 items-center px-3 md:px-4">
        <Link href="/" aria-label={`${SITE.name}, home page`} className="rounded-md">
          <Mark />
        </Link>
      </header>
      <main className="mx-auto grid w-full max-w-[60rem] flex-1 content-center gap-8 px-5 pt-4 pb-16">
        <h1 className="text-3xl leading-[1.05] font-semibold md:text-center md:text-5xl">How do you want to make it?</h1>
        <div className="grid gap-4 md:grid-cols-2 md:gap-5">
          <Choice
            title="Use a template"
            text="Pick a design, add your details and copy it. Best for most people."
            onClick={() => onPick('simple')}
            className="bg-canary border-canary"
          >
            <span className="block h-full overflow-hidden rounded-lg bg-white p-3 md:px-5 md:pt-5">
              <TemplateThumb id="side-by-side" zoom="large" className="h-full" />
            </span>
          </Choice>
          <Choice
            title="Use the advanced editor"
            text="Move things around, change the fonts and spacing, and check it in seven mail apps."
            onClick={() => onPick('advanced')}
            className="bg-muted hover:border-input"
          >
            <span className="grid h-full grid-cols-[4.5rem_1fr] gap-2 overflow-hidden p-0.5 text-[0.8125rem]">
              <span className="bg-background grid place-items-center rounded-md border">Photo</span>
              <span className="grid gap-2">
                {BLOCKS.map((b, i) => (
                  <span
                    key={b}
                    className={`${i === 3 ? 'max-md:hidden' : ''} bg-background flex items-center rounded-md border px-3 py-1.5 ${i === 2 ? 'border-ring ring-ring ring-1' : ''}`}
                  >
                    {b}
                  </span>
                ))}
              </span>
            </span>
          </Choice>
        </div>
        <p className="text-muted-foreground text-sm md:text-center">You can switch at any time, and your signature comes with you.</p>
      </main>
    </div>
  )
}

function Choice({
  title,
  text,
  onClick,
  className,
  children,
}: {
  title: string
  text: string
  onClick: () => void
  className: string
  children: React.ReactNode
}) {
  const textId = useId()
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={title}
      aria-describedby={textId}
      className={`group focus-visible:ring-ring/50 grid content-between gap-6 overflow-hidden rounded-2xl border p-6 text-left transition-[border-color,box-shadow] outline-none hover:shadow-[0_16px_40px_-20px_rgb(16_18_24/0.35)] focus-visible:ring-[3px] md:p-7 ${className}`}
    >
      <span className="block h-[12.5rem] max-md:h-36" aria-hidden>
        {children}
      </span>
      <span className="grid gap-1.5">
        <span className="font-display flex items-center justify-between gap-3 text-xl font-semibold md:text-2xl">
          {title} <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" />
        </span>
        <span id={textId} className="max-w-[36ch] leading-snug">
          {text}
        </span>
      </span>
    </button>
  )
}
