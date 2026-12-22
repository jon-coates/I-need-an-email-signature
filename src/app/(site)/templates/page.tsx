import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { TemplatePreview } from '@/components/site/demos'
import { PageHead } from '@/components/site/page-head'
import { Button } from '@/components/ui/button'
import { TEMPLATES } from '@/lib/sig/templates'

export const metadata: Metadata = {
  title: 'Email signature templates and examples',
  description:
    'Free email signature templates that work in Gmail, Outlook and Apple Mail, with images off and in dark mode. Change any of them.',
  alternates: { canonical: '/templates' },
}

export default function Page() {
  return (
    <>
      <PageHead
        title="Email signature templates and examples"
        lead="Pick the one that’s closest and change what you like. Your details carry over if you switch, so there’s no wrong choice. You can add social links, a booking button or a banner to any of them."
      />
      <div className="wrap grid gap-5 md:grid-cols-2">
        {TEMPLATES.map((t) => (
          <article key={t.id} className="grid grid-rows-[1fr_auto] gap-10 rounded-2xl border p-6 md:p-8">
            <div className="grid items-center">
              <TemplatePreview id={t.id} />
            </div>
            <div className="flex items-end justify-between gap-6 border-t pt-5">
              <div className="grid gap-1.5">
                <h2 className="text-xl font-semibold">{t.name}</h2>
                <p className="text-muted-foreground text-[0.9375rem] leading-snug">{t.blurb}</p>
                <p className="mt-1 flex flex-wrap gap-1.5">
                  {t.tags.map((tag) => (
                    <span key={tag} className="bg-muted rounded-full px-2.5 py-0.5 text-xs">
                      {tag}
                    </span>
                  ))}
                </p>
              </div>
              <Button asChild>
                <Link href={`/build#template=${t.id}`} aria-label={`Use the ${t.name} template`}>
                  Use it <ArrowRight />
                </Link>
              </Button>
            </div>
          </article>
        ))}
        <div className="bg-canary grid content-between gap-10 rounded-2xl p-6 md:p-8">
          <div className="grid gap-3">
            <h2 className="text-3xl font-semibold">Or build your own</h2>
            <p className="max-w-[40ch] leading-relaxed">
              The advanced editor is for people who want to change the layout itself. Add rows, columns and blocks, or take everything out
              and begin with one line of text.
            </p>
          </div>
          <Button asChild className="justify-self-start">
            <Link href="/build?mode=advanced">
              Open the advanced editor <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </>
  )
}
