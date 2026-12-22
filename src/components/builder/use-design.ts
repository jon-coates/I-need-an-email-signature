'use client'

import { useCallback, useReducer } from 'react'
import type { Design } from '@/lib/sig/model'

interface State {
  past: Design[]
  now: Design
  future: Design[]
  /** Consecutive edits with the same key (typing in one field) undo together. */
  key: string
  at: number
}
type Action =
  | { type: 'edit'; fn: (d: Design) => Design; key: string; at: number }
  | { type: 'load'; design: Design; keep: boolean }
  | { type: 'undo' | 'redo' }

const LIMIT = 100
const PAUSE = 1200

function reduce(s: State, a: Action): State {
  switch (a.type) {
    case 'edit': {
      const now = a.fn(s.now)
      if (now === s.now) return s
      const same = a.key !== '' && a.key === s.key && a.at - s.at < PAUSE
      return {
        past: same ? s.past : [...s.past, s.now].slice(-LIMIT),
        now,
        future: [],
        key: a.key,
        at: a.at,
      }
    }
    case 'load':
      return {
        past: a.keep ? [...s.past, s.now] : [],
        now: a.design,
        future: [],
        key: '',
        at: 0,
      }
    case 'undo': {
      const last = s.past.at(-1)
      return last
        ? {
            past: s.past.slice(0, -1),
            now: last,
            future: [s.now, ...s.future],
            key: '',
            at: 0,
          }
        : s
    }
    case 'redo': {
      const [next, ...future] = s.future
      return next ? { past: [...s.past, s.now], now: next, future, key: '', at: 0 } : s
    }
  }
}

export type Edit = (fn: (d: Design) => Design, key?: string) => void

export function useDesign(initial: Design) {
  const [state, dispatch] = useReducer(reduce, {
    past: [],
    now: initial,
    future: [],
    key: '',
    at: 0,
  })
  const edit = useCallback<Edit>((fn, key = '') => dispatch({ type: 'edit', fn, key, at: Date.now() }), [])
  const load = useCallback((design: Design, keep = false) => dispatch({ type: 'load', design, keep }), [])
  const undo = useCallback(() => dispatch({ type: 'undo' }), [])
  const redo = useCallback(() => dispatch({ type: 'redo' }), [])
  return {
    design: state.now,
    edit,
    load,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
  }
}
