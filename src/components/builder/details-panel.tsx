'use client'

import { Plus, X } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PLATFORM_LABELS, PLATFORMS, safeUrl, type Design, type DetailKey, type Platform } from '@/lib/sig/model'
import { Field } from './field'
import { Hint } from './tips'
import type { Edit } from './use-design'

export function SocialLinks({ design, edit }: { design: Design; edit: Edit }) {
  const d = design.details
  const setSocials = (socials: typeof d.socials, key = '') => edit((x) => ({ ...x, details: { ...x.details, socials } }), key)
  const unused = PLATFORMS.filter((p) => !d.socials.some((s) => s.platform === p))
  return (
    <div className="grid gap-3">
      {d.socials.map((s, i) => (
        <div key={`${s.platform}-${i}`} className="flex gap-2">
          <Select
            value={s.platform}
            onValueChange={(v) => setSocials(d.socials.map((x, n) => (n === i ? { ...x, platform: v as Platform } : x)))}
          >
            <SelectTrigger className="w-32 shrink-0" aria-label="Network">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PLATFORMS.map((p) => (
                <SelectItem key={p} value={p} disabled={p !== s.platform && !unused.includes(p)}>
                  {PLATFORM_LABELS[p]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            aria-label={`${PLATFORM_LABELS[s.platform]} link`}
            placeholder="Link to your profile"
            value={s.url}
            inputMode="url"
            maxLength={1000}
            aria-invalid={s.url.trim() !== '' && !safeUrl(s.url)}
            onChange={(e) =>
              setSocials(
                d.socials.map((x, n) => (n === i ? { ...x, url: e.target.value } : x)),
                `s-${i}`,
              )
            }
          />
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remove ${PLATFORM_LABELS[s.platform]}`}
            onClick={() => setSocials(d.socials.filter((_, n) => n !== i))}
          >
            <X />
          </Button>
        </div>
      ))}
      {d.socials.length < 10 && (
        <Button
          variant="outline"
          size="sm"
          className="justify-self-start"
          onClick={() => setSocials([...d.socials, { platform: unused[0], url: '' }])}
        >
          <Plus /> Add a link
        </Button>
      )}
    </div>
  )
}

export function DetailsPanel({ design, edit }: { design: Design; edit: Edit }) {
  const d = design.details
  const set = (key: DetailKey) => (value: string) => edit((x) => ({ ...x, details: { ...x.details, [key]: value } }), `d-${key}`)

  return (
    <Accordion type="multiple" defaultValue={['you', 'reach', 'social']}>
      <AccordionItem value="you">
        <AccordionTrigger>About you</AccordionTrigger>
        <AccordionContent className="grid gap-4 px-0.5 pt-1 pb-6">
          <Field label="Name" value={d.name} onChange={set('name')} autoComplete="name" maxLength={120} />
          <Field
            label="Job title"
            value={d.role}
            onChange={set('role')}
            autoComplete="organization-title"
            maxLength={160}
            hint="Say what you do. An internal grade like “Level 5” means nothing to a client."
          />
          <Field label="Company" value={d.company} onChange={set('company')} autoComplete="organization" maxLength={120} />
          <Field
            label="Pronouns"
            value={d.pronouns}
            onChange={set('pronouns')}
            maxLength={40}
            hint="Optional. Shown in brackets after your name."
          />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="reach">
        <AccordionTrigger>How to reach you</AccordionTrigger>
        <AccordionContent className="grid gap-4 px-0.5 pt-1 pb-6">
          <Field
            label="Mobile"
            value={d.mobile}
            onChange={set('mobile')}
            type="tel"
            autoComplete="tel"
            maxLength={60}
            hint="Start with your country code, like +61, so it can be tapped from anywhere."
          />
          <Field label="Office phone" value={d.phone} onChange={set('phone')} type="tel" maxLength={60} />
          <Field
            label="Email"
            value={d.email}
            onChange={set('email')}
            type="email"
            autoComplete="email"
            maxLength={200}
            hint="Worth including. It survives when your email is forwarded or printed."
          />
          <Field
            label="Website"
            value={d.website}
            onChange={set('website')}
            inputMode="url"
            maxLength={300}
            placeholder="example.com"
            error={d.website.trim() && !safeUrl(d.website) ? 'This isn’t a web address yet.' : undefined}
          />
          <Field
            label="Booking link"
            value={d.booking}
            onChange={set('booking')}
            inputMode="url"
            maxLength={500}
            error={d.booking.trim() && !safeUrl(d.booking) ? 'This isn’t a web address yet.' : undefined}
            hint="From Calendly, Cal.com, Google or Microsoft Bookings. The button block uses it."
          />
          <Field
            label="Address"
            value={d.address}
            onChange={set('address')}
            maxLength={240}
            hint="Only if people visit or post things to you. Add it to a contact block under Layout."
          />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="social">
        <AccordionTrigger>Social links</AccordionTrigger>
        <AccordionContent className="grid gap-3 px-0.5 pt-1 pb-6">
          <Hint>Two or three is plenty. Pick the ones you’d want a client to follow.</Hint>
          <SocialLinks design={design} edit={edit} />
        </AccordionContent>
      </AccordionItem>

      <AccordionItem value="legal">
        <AccordionTrigger>Small print</AccordionTrigger>
        <AccordionContent className="grid gap-4 px-0.5 pt-1 pb-6">
          <Field
            label="Company details or disclaimer"
            long
            value={d.legal}
            onChange={set('legal')}
            maxLength={1200}
            placeholder="Banksia Studio Pty Ltd, ABN 00 000 000 000"
            hint="Leave it empty unless you’re required to have it. Many Australian companies add their ABN or ACN. It repeats under every reply, so keep it short."
          />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
