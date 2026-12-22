import type { MetadataRoute } from 'next'
import { GUIDES } from '@/content/guides'
import { LESSONS } from '@/content/lessons'
import { SITE } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    '',
    '/build',
    '/templates',
    '/teams',
    '/guides',
    '/learn',
    '/privacy',
    ...GUIDES.map((g) => `/guides/${g.slug}`),
    ...LESSONS.map((l) => `/learn/${l.slug}`),
  ].map((path) => ({ url: `${SITE.url}${path}`, lastModified: SITE.written }))
}
