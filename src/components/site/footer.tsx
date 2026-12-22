import Link from 'next/link'
import { GUIDES } from '@/content/guides'
import { LESSONS } from '@/content/lessons'
import { SITE } from '@/lib/site'
import { CookieSettings } from './cookies'
import { Wordmark } from './logo'

export function Footer() {
  const columns = [
    {
      title: 'Make one',
      links: [
        ['/build', 'Build a signature'],
        ['/templates', 'Templates'],
        ['/teams', 'Teams'],
        ['/privacy', 'Privacy'],
        ...(SITE.repo ? [[SITE.repo, 'Source code']] : []),
      ],
    },
    {
      title: 'Setup guides',
      links: GUIDES.map((g) => [`/guides/${g.slug}`, g.app]),
    },
    {
      title: 'Learn',
      links: LESSONS.map((l) => [`/learn/${l.slug}`, l.short]),
    },
  ]
  return (
    <footer className="mt-24 border-t">
      <div className="wrap grid grid-cols-2 gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="grid content-start gap-3 max-md:col-span-2">
          <Wordmark />
          <p className="text-muted-foreground max-w-[34ch] text-sm leading-relaxed">
            A free, open source email signature builder. Made in Australia, released under the MIT licence.
          </p>
        </div>
        {columns.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="mb-3 font-sans text-sm font-semibold tracking-normal">{c.title}</h2>
            <ul className="grid gap-2">
              {c.links.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-muted-foreground hover:text-foreground text-sm">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wrap">
        <p className="text-muted-foreground border-t py-6 text-xs leading-relaxed">
          Not affiliated with Google, Microsoft, Apple, Mozilla or the social networks shown. Previews are simulations based on data from{' '}
          <a href="https://www.caniemail.com" className="underline underline-offset-2">
            Can I email
          </a>
          . Brand icons by{' '}
          <a href="https://fontawesome.com" className="underline underline-offset-2">
            Font Awesome
          </a>{' '}
          (CC BY 4.0). Photo by{' '}
          <a href="https://unsplash.com/photos/kXmKqYOGA4Y" className="underline underline-offset-2">
            Christina @ wocintechchat.com
          </a>{' '}
          on Unsplash. The name and details beside it are made up.{' '}
          <CookieSettings className="hover:text-foreground cursor-pointer underline underline-offset-2" />
        </p>
      </div>
    </footer>
  )
}
