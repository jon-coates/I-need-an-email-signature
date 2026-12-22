import { ArrowUpRight, Lightbulb } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { articleGraph, StructuredData } from '@/components/site/structured-data'
import { Button } from '@/components/ui/button'
import { getGuide, GUIDES, type Guide } from '@/content/guides'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }))

const titleOf = (app: string) => `How to add an email signature in ${app.endsWith(' app') ? 'the ' : ''}${app}`
const describe = (g: Guide) => `${g.intro} ${g.steps.length} steps, plus what to do if it goes wrong.`

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = getGuide((await params).slug)
  return g
    ? {
        // The site’s name would repeat “email signature”.
        title: { absolute: titleOf(g.app) },
        description: describe(g),
        alternates: { canonical: `/guides/${g.slug}` },
      }
    : {}
}

export default async function Page({ params }: Props) {
  const g = getGuide((await params).slug)
  if (!g) notFound()
  return (
    <div className="wrap grid gap-12 pt-12 md:pt-16 lg:grid-cols-[220px_minmax(0,42rem)] lg:gap-20">
      <StructuredData
        graph={articleGraph({
          title: titleOf(g.app),
          description: describe(g),
          path: `/guides/${g.slug}`,
          parent: { name: 'Setup guides', path: '/guides' },
        })}
      />
      <nav aria-label="Setup guides" className="max-lg:hidden">
        <ul className="sticky top-24 grid gap-0.5">
          {GUIDES.map((x) => (
            <li key={x.slug}>
              <Link
                href={`/guides/${x.slug}`}
                aria-current={x.slug === g.slug ? 'page' : undefined}
                className="text-muted-foreground hover:text-foreground aria-[current]:bg-muted aria-[current]:text-foreground block rounded-md px-3 py-1.5 text-[0.9375rem] aria-[current]:font-medium"
              >
                {x.app}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="grid content-start gap-10">
        <header className="grid gap-4">
          <p className="text-muted-foreground text-sm">
            <Link href="/guides" className="hover:text-foreground underline underline-offset-3">
              Setup guides
            </Link>
            , {g.minutes} min
          </p>
          <h1 className="text-4xl leading-[1.05] font-semibold md:text-5xl">{titleOf(g.app)}</h1>
          <p className="text-muted-foreground text-lg leading-relaxed">{g.intro}</p>
          <p className="text-sm font-medium">{g.where}</p>
        </header>

        <div className="bg-canary-soft flex flex-wrap items-center justify-between gap-4 rounded-xl p-5">
          <p className="max-w-[34ch] text-[0.9375rem] leading-snug">
            {g.use === 'designed'
              ? 'You’ll need your signature on the clipboard. Copy it from the last step of the builder.'
              : 'This app uses text signatures. In the builder, open Share and choose Copy as text.'}
          </p>
          <Button asChild>
            <Link href="/build">Open the builder</Link>
          </Button>
        </div>

        <ol className="grid">
          {g.steps.map((s, i) => (
            <li key={s.title} className="relative grid grid-cols-[2.5rem_1fr] gap-4 pb-8 last:pb-0">
              {i < g.steps.length - 1 && <span aria-hidden className="absolute top-10 bottom-0 left-5 w-px bg-border" />}
              <span className="bg-muted font-display grid size-10 place-items-center rounded-full font-semibold">{i + 1}</span>
              <div className="grid gap-1 pt-1.5">
                <h2 className="text-lg font-semibold">{s.title}</h2>
                <p className="text-muted-foreground leading-relaxed">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        {g.note && (
          <p className="bg-muted flex gap-3 rounded-xl p-5 leading-relaxed">
            <Lightbulb className="mt-1 size-4 shrink-0" /> {g.note}
          </p>
        )}

        <section>
          <h2 className="mb-2 text-2xl font-semibold">If it goes wrong</h2>
          <dl className="divide-y">
            {g.trouble.map((t) => (
              <div key={t.problem} className="grid gap-1.5 py-5">
                <dt className="font-semibold">{t.problem}</dt>
                <dd className="text-muted-foreground leading-relaxed">{t.answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        <footer className="text-muted-foreground grid gap-2 border-t pt-6 text-sm leading-relaxed">
          <p>
            Written in December 2026 from the apps’ own help pages and user reports. Menus move around, so if yours is different, look for
            “signature” in the app’s settings search.
          </p>
          {g.source && (
            <a href={g.source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-3">
              {g.source.label} <ArrowUpRight className="size-3.5" />
            </a>
          )}
        </footer>
      </article>
    </div>
  )
}
