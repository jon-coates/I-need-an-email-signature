'use client'

import { cn } from 'cn'
import { useMemo, useSyncExternalStore } from 'react'
import { isDark, simulate, type Client, type Scenario } from '@/lib/sig/clients'
import { escapeHtml } from '@/lib/sig/render'
import { MailFrame } from './mail-frame'

const never = () => () => {}
/** simulate() needs DOMParser, which only browsers have. */
export const useInBrowser = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  )

const FONT: Partial<Record<Client['id'], string>> = {
  'outlook-classic': 'Calibri, Carlito, Arial, sans-serif',
  outlook: 'Aptos, Calibri, Carlito, sans-serif',
  'apple-mail': 'Helvetica, Arial, sans-serif',
  iphone: '-apple-system, Helvetica, Arial, sans-serif',
}

export interface MailPreviewProps {
  html: string
  client: Client
  scenario: Scenario
  /** Shows the signature again in the quoted message underneath. */
  reply?: boolean
  /** Only the signature, with no message or window around it. */
  bare?: boolean
  sender?: string
  xray?: boolean
  selected?: string | null
  onPick?: (id: string) => void
  className?: string
}

export function MailPreview({
  html,
  client,
  scenario,
  reply,
  bare,
  sender = 'Mina Okafor',
  xray,
  selected,
  onPick,
  className,
}: MailPreviewProps) {
  const inBrowser = useInBrowser()
  const dark = isDark(client, scenario)
  const body = useMemo(() => {
    if (!inBrowser) return ''
    const sig = simulate(html, client, scenario)
    if (bare) return sig
    const plain = sig.replace(/ data-b="[^"]*"/g, '')
    // Quieter than the signature, which is what people are here to look at.
    const message = (inner: string) => `<div style="color:${dark ? '#9a9ea7' : '#737780'}">${inner}</div>`
    const quoted = reply
      ? `<div style="margin-top:22px;padding-left:12px;border-left:2px solid ${dark ? '#4a4d55' : '#c9ccd1'}">${message(`<p>On Tuesday, ${escapeHtml(sender)} wrote:</p><p>Hi Priya, here are the drawings we talked about.</p><p>Kind regards,</p>`)}${plain}</div>`
      : ''
    return `${message(`<p>Hi Priya,</p><p>${reply ? 'Any luck with those drawings?' : 'Thanks for your time today. The updated drawings are attached.'}</p><p>Kind regards,</p>`)}${sig}${quoted}`
  }, [inBrowser, html, client, scenario, bare, reply, sender, dark])

  const frame = (
    <MailFrame
      html={body}
      title={`Your signature in ${client.name}`}
      dark={dark}
      xray={xray}
      font={FONT[client.id]}
      padding={bare ? 0 : client.where === 'phone' ? 16 : 24}
      selected={selected}
      onPick={onPick}
    />
  )
  if (bare) return <div className={className}>{frame}</div>

  const phone = client.where === 'phone'
  // Every app darkens its own window. Only some darken the message.
  const chrome = scenario.dark
  return (
    <div
      className={cn(
        'overflow-hidden border shadow-[0_1px_2px_rgb(16_18_24/0.05),0_12px_32px_-12px_rgb(16_18_24/0.18)] transition-colors',
        phone ? 'mx-auto w-full max-w-[375px] rounded-[2rem] border-[6px] border-foreground' : 'w-full rounded-xl',
        chrome ? 'bg-[#26282d] text-[#e6e7ea]' : 'bg-white text-foreground',
        !phone && chrome && 'border-[#3a3d44]',
        className,
      )}
    >
      <div className={cn('flex items-center gap-3 border-b px-4 py-3', phone && 'pt-4', chrome && 'border-[#3a3d44]')}>
        <span
          aria-hidden
          className={cn(
            'grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold',
            chrome ? 'bg-[#4a4d55]' : 'bg-canary',
          )}
        >
          {(sender.trim()[0] ?? 'M').toUpperCase()}
        </span>
        <div className="min-w-0 text-sm leading-tight">
          <div className="truncate font-medium">{sender}</div>
          <div className="truncate text-xs opacity-65">{reply ? 'Re: Updated drawings' : 'Updated drawings'}</div>
        </div>
        <span className="ml-auto shrink-0 text-xs opacity-65">{client.name}</span>
      </div>
      {!scenario.images && (
        <div className={cn('border-b px-4 py-2 text-xs', chrome ? 'border-[#3a3d44] bg-[#303238]' : 'bg-muted')}>
          Images in this message are hidden.
        </div>
      )}
      {frame}
    </div>
  )
}
