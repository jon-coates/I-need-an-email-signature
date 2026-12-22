import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { articleGraph, StructuredData } from '@/components/site/structured-data'
import { Button } from '@/components/ui/button'
import { getLesson, LESSONS } from '@/content/lessons'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => LESSONS.map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = getLesson((await params).slug)
  return l
    ? {
        title: l.title,
        description: l.summary,
        alternates: { canonical: `/learn/${l.slug}` },
      }
    : {}
}

export default async function Page({ params }: Props) {
  const { slug } = await params
  const lesson = getLesson(slug)
  if (!lesson) notFound()
  const next = LESSONS[(LESSONS.indexOf(lesson) + 1) % LESSONS.length]
  return (
    <article className="mx-auto w-full max-w-[46rem] px-5 pt-12 md:pt-16">
      <StructuredData
        graph={articleGraph({
          title: lesson.title,
          description: lesson.summary,
          path: `/learn/${slug}`,
          parent: { name: 'Learn', path: '/learn' },
        })}
      />
      <header className="grid gap-4">
        <p className="text-muted-foreground text-sm">
          <Link href="/learn" className="hover:text-foreground underline underline-offset-3">
            Learn
          </Link>
          , {lesson.minutes} min read
        </p>
        <h1 className="text-4xl leading-[1.05] font-semibold md:text-5xl">{lesson.title}</h1>
        <p className="text-muted-foreground text-lg leading-relaxed">{lesson.summary}</p>
      </header>
      <section aria-labelledby="gist" className="bg-canary-soft my-10 rounded-2xl p-6">
        <h2 id="gist" className="mb-3 text-lg font-semibold">
          The short version
        </h2>
        <ul className="grid list-disc gap-2 pl-5 leading-relaxed">
          {lesson.gist.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
      </section>
      <div className="prose-kr text-[1.0625rem]">{lesson.body()}</div>
      <footer className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t pt-8">
        <Link href={`/learn/${next.slug}`} className="group grid gap-1">
          <span className="text-muted-foreground text-sm">Next</span>
          <span className="font-display flex items-center gap-2 text-lg font-semibold">
            {next.title} <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-1" />
          </span>
        </Link>
        <Button asChild>
          <Link href="/build">Build your signature</Link>
        </Button>
      </footer>
    </article>
  )
}
