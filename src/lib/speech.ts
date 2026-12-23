import type { ReadingItem } from './sig/render'

type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'localService' | 'default'>

/**
 * An English voice that runs on this device. Voices with localService false
 * send the words to a server, and a signature is somebody's contact details.
 */
export function pickVoice<V extends Voice>(voices: readonly V[], language: string): V | null {
  const norm = (s: string) => s.replace('_', '-').toLowerCase()
  const score = (v: V) =>
    (norm(v.lang) === norm(language) ? 8 : 0) + (norm(v.lang) === 'en-au' ? 4 : norm(v.lang) === 'en-gb' ? 2 : 0) + (v.default ? 1 : 0)
  const usable = voices.filter((v) => v.localService && norm(v.lang).startsWith('en'))
  return usable.sort((a, b) => score(b) - score(a))[0] ?? null
}

export const spoken = (item: ReadingItem) => (item.kind === 'link' || item.kind === 'image' ? `${item.text}, ${item.kind}` : item.text)
