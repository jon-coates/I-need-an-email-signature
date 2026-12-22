import { SITE } from '@/lib/site'

const PUBLISHER = { '@type': 'Organization', '@id': `${SITE.url}/#organisation`, name: SITE.name, url: SITE.url }

/**
 * Schema.org data for search engines. Only describe what the page shows.
 * Google stopped showing results for FAQPage and HowTo, so there are none here,
 * and ratings stay out until there are real reviews to back them.
 */
export function StructuredData({ graph }: { graph: object[] }) {
  // A "<" in the data could otherwise close the script tag.
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}

export const siteGraph = () => [
  { ...PUBLISHER, logo: `${SITE.url}/icon.svg` },
  {
    '@type': 'WebSite',
    '@id': `${SITE.url}/#website`,
    name: SITE.name,
    alternateName: new URL(SITE.url).host,
    url: `${SITE.url}/`,
    inLanguage: 'en-AU',
    publisher: { '@id': PUBLISHER['@id'] },
  },
  {
    '@type': 'WebApplication',
    name: SITE.name,
    url: `${SITE.url}/build`,
    description: SITE.description,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Needs JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'AUD' },
    publisher: { '@id': PUBLISHER['@id'] },
  },
]

interface Piece {
  title: string
  description: string
  path: string
  /** The list page this one belongs to. */
  parent: { name: string; path: string }
}

export const articleGraph = ({ title, description, path, parent }: Piece) => [
  {
    '@type': 'Article',
    headline: title,
    description,
    url: `${SITE.url}${path}`,
    mainEntityOfPage: `${SITE.url}${path}`,
    image: `${SITE.url}/opengraph-image.png`,
    datePublished: SITE.written,
    dateModified: SITE.written,
    inLanguage: 'en-AU',
    author: PUBLISHER,
    publisher: PUBLISHER,
  },
  {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.url}/` },
      { '@type': 'ListItem', position: 2, name: parent.name, item: `${SITE.url}${parent.path}` },
      { '@type': 'ListItem', position: 3, name: title },
    ],
  },
]
