import { expect, test } from '@playwright/test'

/** What a crawler gets: the HTML as sent, before any script runs. */
const PAGES = ['/', '/templates', '/guides', '/guides/gmail', '/learn', '/learn/what-to-include', '/learn/fonts', '/teams', '/build']

test('every page has its own title, description and canonical address', async ({ request }) => {
  const seen = new Set<string>()
  for (const path of PAGES) {
    const html = await (await request.get(path)).text()
    const title = /<title>([^<]+)/.exec(html)?.[1] ?? ''
    const description = /<meta name="description" content="([^"]+)/.exec(html)?.[1] ?? ''
    expect(seen.has(title) || seen.has(description), path).toBe(false)
    seen.add(title).add(description)
    const canonical = /<link rel="canonical" href="([^"]+)/.exec(html)?.[1] ?? ''
    expect(new URL(canonical).pathname, path).toBe(path)
    expect(html.match(/<h1/g) ?? [], path).toHaveLength(1)
  }
})

test('structured data parses, and matches the page', async ({ request }) => {
  for (const [path, types] of [
    ['/', ['Organization', 'WebSite', 'WebApplication']],
    ['/guides/gmail', ['Article', 'BreadcrumbList']],
    ['/learn/what-to-include', ['Article', 'BreadcrumbList']],
    ['/learn/fonts', ['Article', 'BreadcrumbList']],
  ] as const) {
    const html = await (await request.get(path)).text()
    const data = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(html)![1])
    expect(data['@graph'].map((x: { '@type': string }) => x['@type'])).toEqual(types)
    if (data['@graph'][0].headline) expect(html).toContain(`${data['@graph'][0].headline}</h1>`)
    expect(JSON.stringify(data)).not.toMatch(/aggregateRating|"review"/)
  }
})

test('answers are in the page before any script runs', async ({ request }) => {
  expect(await (await request.get('/')).text()).toContain('Your name, your job title, your company and one or two ways to reach you')
  expect(await (await request.get('/guides/gmail')).text()).toContain('Gmail allows 10,000 characters')
})

test('shared links count as one page', async ({ request }) => {
  const html = await (await request.get('/build?name=Ada%20Lim')).text()
  expect(html).toMatch(/rel="canonical" href="[^"?]+\/build"/)
})
