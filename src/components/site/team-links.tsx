'use client'

import { Copy, Download, FlaskConical } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { download } from '@/lib/image-tools'
import { fromParams, teamLinks } from '@/lib/sig/link'
import { parseDesign, type Design } from '@/lib/sig/model'
import { designFrom, TEMPLATES } from '@/lib/sig/templates'

const EXAMPLE = `name\trole\tmobile\temail
Mina Okafor\tProject lead\t+61 491 570 156\tmina@example.com
Tom Reyes\tDesigner\t+61 491 570 157\ttom@example.com
Ada Lim\tEngineer\t+61 491 570 158\tada@example.com`

/** Reads the design from a pasted builder link. */
function fromLink(link: string): Design | null {
  try {
    const url = new URL(link.trim())
    return fromParams(new URLSearchParams(url.hash.slice(1))) ?? fromParams(url.searchParams)
  } catch {
    return null
  }
}
// A name starting with one of these would run as a formula in a spreadsheet.
const csv = (s: string) => `"${(/^[=+\-@\t]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`

export function TeamLinks() {
  const [base, setBase] = useState('plain')
  const [link, setLink] = useState('')
  const [draft, setDraft] = useState<Design | null>(null)
  const [people, setPeople] = useState('')
  const [origin, setOrigin] = useState('')

  useEffect(() => {
    setOrigin(location.origin)
    try {
      const d = parseDesign(JSON.parse(localStorage.getItem('kr:draft') ?? 'null'))
      if (d) {
        setDraft(d)
        setBase('draft')
      }
    } catch {
      // No draft in this browser.
    }
  }, [])

  const linked = base === 'link' ? fromLink(link) : null
  const design = useMemo(() => (base === 'draft' && draft ? draft : base === 'link' ? linked : designFrom(base)), [base, draft, linked])
  const result = useMemo(() => (design ? teamLinks(people, design, origin) : null), [design, people, origin])
  const rows = result?.people ?? []
  const table = rows.map((p) => `${p.name}\t${p.link}`).join('\n')

  return (
    <div className="grid gap-px overflow-hidden rounded-2xl border bg-border lg:grid-cols-2">
      <div className="bg-background grid content-start gap-6 p-6 md:p-8">
        <div className="grid gap-1.5">
          <Label htmlFor="base">Design</Label>
          <Select value={base} onValueChange={setBase}>
            <SelectTrigger id="base" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {draft && <SelectItem value="draft">The one I’ve been building</SelectItem>}
              <SelectItem value="link">From a link…</SelectItem>
              {TEMPLATES.map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  {t.name} template
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {base === 'draft' && (
            <p className="text-muted-foreground text-[0.8125rem]">
              Your logo, company, office phone and design are shared. Your own name and contact details aren’t.
            </p>
          )}
        </div>
        {base === 'link' && (
          <div className="grid gap-1.5">
            <Label htmlFor="link">Link from the builder</Label>
            <Input id="link" value={link} onChange={(e) => setLink(e.target.value)} aria-invalid={link !== '' && !linked} />
            {link !== '' && !linked && (
              <p className="text-fix text-[0.8125rem]">This isn’t a link from the builder. Use Share, then Copy link for your team.</p>
            )}
          </div>
        )}
        <div className="grid gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="people">People</Label>
            <Button variant="ghost" size="sm" onClick={() => setPeople(EXAMPLE)}>
              <FlaskConical /> Try an example
            </Button>
          </div>
          <Textarea
            id="people"
            value={people}
            onChange={(e) => setPeople(e.target.value)}
            spellCheck={false}
            className="min-h-52 font-mono text-xs whitespace-pre"
            placeholder={'name\trole\tmobile\temail'}
          />
          <p className="text-muted-foreground text-[0.8125rem] leading-snug">
            Copy the cells from Excel or Google Sheets, headings included, or paste a CSV. Columns can be name, role, company, email, phone,
            mobile, website, photo, linkedin and so on. Up to 500 people.
          </p>
        </div>
      </div>
      <div className="bg-muted grid content-start gap-4 p-6 md:p-8">
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold" aria-live="polite">
            {rows.length ? `${rows.length} ${rows.length === 1 ? 'link' : 'links'}` : 'Links'}
          </h3>
          {rows.length > 0 && (
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  navigator.clipboard.writeText(table).then(
                    () => toast.success('Copied. Paste into a spreadsheet for two columns.'),
                    () => toast.error('Your browser blocked copying. Download the CSV instead.'),
                  )
                }
              >
                <Copy /> Copy all
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  download(
                    new Blob([`\uFEFFname,link\n${rows.map((p) => `${csv(p.name)},${csv(p.link)}`).join('\n')}`], { type: 'text/csv' }),
                    'signature-links.csv',
                  )
                }
              >
                <Download /> CSV
              </Button>
            </div>
          )}
        </div>
        {result?.problem && <p className="text-fix text-sm">{result.problem}</p>}
        {result && result.ignored.length > 0 && (
          <p className="text-consider text-sm">
            We didn’t recognise {result.ignored.join(', ')}, so {result.ignored.length === 1 ? 'that column was' : 'those columns were'}{' '}
            left out.
          </p>
        )}
        {rows.length ? (
          <ul className="bg-background max-h-96 divide-y overflow-y-auto rounded-xl border">
            {rows.map((p, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3">
                <span className="w-32 shrink-0 truncate text-sm font-medium">{p.name}</span>
                <a
                  href={p.link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted-foreground min-w-0 flex-1 truncate text-xs underline underline-offset-3"
                >
                  {p.link}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          !result?.problem && (
            <p className="text-muted-foreground text-sm leading-relaxed">
              Links show up here as you paste. It all happens in your browser, and your list isn’t sent to us.
            </p>
          )
        )}
      </div>
    </div>
  )
}
