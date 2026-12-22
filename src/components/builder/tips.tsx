'use client'

import { createContext, useContext } from 'react'

/** How much the builder explains. The controls are the same at every level. */
export type TipLevel = 'quiet' | 'helpful' | 'deep'
export const TIP_LEVELS: { id: TipLevel; label: string; blurb: string }[] = [
  {
    id: 'quiet',
    label: 'Just the tool',
    blurb: 'Only tells you when something needs fixing.',
  },
  {
    id: 'helpful',
    label: 'Explain as I go',
    blurb: 'Short tips beside each field, and why each check matters.',
  },
  {
    id: 'deep',
    label: 'Show me the workings',
    blurb: 'Adds the email code, table outlines and technical notes.',
  },
]

export const TipsContext = createContext<TipLevel>('helpful')
export const useTips = () => useContext(TipsContext)

export function Hint({ children, deep, id }: { children: React.ReactNode; deep?: boolean; id?: string }) {
  const level = useTips()
  if (level === 'quiet' || (deep && level !== 'deep')) return null
  return (
    <p id={id} className="text-muted-foreground text-[0.8125rem] leading-snug">
      {children}
    </p>
  )
}
