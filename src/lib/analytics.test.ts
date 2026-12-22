import { describe, expect, it } from 'vitest'
import { canRecord, cleanUrl } from './analytics'

const at = (path: string) => `https://site.test${path}`
const path = (href: string) => cleanUrl(at(href)).replace('http://localhost:3000', '')

describe('what analytics can see', () => {
  it('drops details from addresses', () => {
    expect(path('/build#name=Ada+Lim&mobile=0491570156')).toBe('/build')
    expect(path('/build?name=Ada&saved=abc')).toBe('/build')
    expect(path('/Ada-Lim/0491570156')).toBe('/not-found')
  })
  it('keeps campaign tags, unless they hold something else', () => {
    expect(path('/?utm_source=linkedin&name=Ada')).toBe('/?utm_source=linkedin')
    expect(path('/?utm_source=ada@example.com')).toBe('/')
  })
  it('only allows recordings on public pages with a plain address', () => {
    for (const ok of ['/', '/templates', '/learn/fonts', '/guides/gmail', '/#content', '/?utm_source=x'])
      expect(canRecord(at(ok)), ok).toBe(true)
    for (const no of ['/build', '/build#name=Ada', '/teams', '/account', '/sign-in', '/?name=Ada', '/#name=Ada', '/other'])
      expect(canRecord(at(no)), no).toBe(false)
  })
})
