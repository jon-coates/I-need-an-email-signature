'use client'

import { cn } from 'cn'
import { Link2, Monitor, Square, TriangleAlert, Type, Volume2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { ReadingItem } from '@/lib/sig/render'
import { pickVoice, spoken } from '@/lib/speech'
import { Hint } from './tips'

/** What a screen reader gets, in order, and a way to hear it. */
export function Listen({ items }: { items: ReadingItem[] }) {
  // undefined until the browser has listed its voices.
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null | undefined>(undefined)
  const [at, setAt] = useState<number | null>(null)
  const run = useRef(0)
  // Some browsers drop an utterance nothing refers to, and its events with it.
  const queue = useRef<SpeechSynthesisUtterance[]>([])
  const script = JSON.stringify(items)

  useEffect(() => {
    const synth = window.speechSynthesis
    if (!synth) {
      const none = setTimeout(() => setVoice(null))
      return () => clearTimeout(none)
    }
    const look = () => setVoice(pickVoice(synth.getVoices(), navigator.language))
    // Browsers list voices late, and some never announce them.
    const timers = [0, 400, 1500].map((ms) => setTimeout(look, ms))
    synth.addEventListener?.('voiceschanged', look)
    return () => {
      timers.forEach(clearTimeout)
      synth.removeEventListener?.('voiceschanged', look)
    }
  }, [])

  // Stops when the signature changes, or on leaving the tab.
  useEffect(
    () => () => {
      run.current += 1
      if (queue.current.length) window.speechSynthesis?.cancel()
      queue.current = []
      setAt(null)
    },
    [script],
  )

  const stop = () => {
    run.current += 1
    queue.current = []
    window.speechSynthesis.cancel()
    setAt(null)
  }
  const play = () => {
    if (!voice) return
    stop()
    const id = run.current
    setAt(0)
    queue.current = items.map((item, i) => {
      const u = new SpeechSynthesisUtterance(spoken(item))
      u.voice = voice
      u.lang = voice.lang
      u.onstart = () => run.current === id && setAt(i)
      u.onerror = () => run.current === id && stop()
      if (i === items.length - 1) u.onend = () => run.current === id && stop()
      return u
    })
    queue.current.forEach((u) => window.speechSynthesis.speak(u))
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Hint>What someone hears, in order. Anything marked in red tells them nothing.</Hint>
        {items.length > 0 && voice && (
          <Button size="sm" onClick={at === null ? play : stop}>
            {at === null ? <Volume2 /> : <Square className="fill-current" />} {at === null ? 'Listen' : 'Stop'}
          </Button>
        )}
      </div>
      <ol className="bg-background divide-y overflow-hidden rounded-xl border">
        {items.map((r, i) => {
          const Icon = r.kind === 'link' ? Link2 : r.kind === 'image' ? Monitor : r.kind === 'missing' ? TriangleAlert : Type
          return (
            <li
              key={i}
              data-speaking={at === i || undefined}
              className={cn(
                'flex items-baseline gap-3 px-5 py-3 text-sm transition-colors',
                r.kind === 'missing' && 'text-fix',
                at === i && 'bg-canary-soft',
              )}
            >
              <Icon className="size-4 shrink-0 translate-y-0.5 opacity-60" aria-hidden />
              <span>
                {r.text}
                {r.kind !== 'text' && r.kind !== 'missing' && <span className="text-muted-foreground">, {r.kind}</span>}
              </span>
            </li>
          )
        })}
        {items.length === 0 && <li className="text-muted-foreground px-5 py-3 text-sm">Add your details to hear the signature.</li>}
      </ol>
      {items.length > 0 && voice === null && (
        <p className="text-muted-foreground text-[0.8125rem] leading-snug">
          To hear it, open this page in a browser that has an English voice installed on your device.
        </p>
      )}
      {items.length > 0 && voice && <Hint>This uses a voice on your device. A screen reader can say symbols and numbers differently.</Hint>}
    </div>
  )
}
