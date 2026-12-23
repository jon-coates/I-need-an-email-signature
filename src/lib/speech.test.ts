import { describe, expect, it } from 'vitest'
import { pickVoice, spoken } from './speech'

const voice = (lang: string, localService = true) => ({ lang, localService, default: false })

describe('pickVoice', () => {
  it('never uses a voice that sends the words away', () => {
    expect(pickVoice([voice('en-AU', false)], 'en-AU')).toBeNull()
    expect(pickVoice([voice('en-AU', false), voice('en-US')], 'en-AU')?.lang).toBe('en-US')
  })
  it('prefers their own English, then Australian, and skips other languages', () => {
    const all = [voice('fr-FR'), voice('en-US'), voice('en_AU'), voice('en-IE')]
    expect(pickVoice(all, 'en-IE')?.lang).toBe('en-IE')
    expect(pickVoice(all, 'fr-FR')?.lang).toBe('en_AU')
    expect(pickVoice([voice('fr-FR')], 'fr-FR')).toBeNull()
  })
})

it('says what kind of thing a link or image is', () => {
  expect(spoken({ kind: 'link', text: 'LinkedIn' })).toBe('LinkedIn, link')
  expect(spoken({ kind: 'text', text: 'Ada Lim' })).toBe('Ada Lim')
})
