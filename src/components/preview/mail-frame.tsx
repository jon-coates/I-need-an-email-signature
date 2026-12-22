'use client'

import { cn } from 'cn'
import { useCallback, useEffect, useRef, useState } from 'react'
import { DARK_PAGE } from '@/lib/sig/clients'

const XRAY =
  'table{outline:1px solid rgba(37,99,235,.55)}td{outline:1px dashed rgba(217,70,0,.6);outline-offset:-2px}img{outline:2px solid rgba(23,115,75,.7);outline-offset:-1px}'
const EDIT =
  '[data-b]{cursor:pointer}[data-b]:hover{outline:1px dashed #3a5bd9;outline-offset:3px}[data-b][data-on]{outline:2px solid #3a5bd9;outline-offset:3px;border-radius:2px}'

interface Props {
  html: string
  title: string
  dark?: boolean
  xray?: boolean
  font?: string
  padding?: number
  selected?: string | null
  onPick?: (id: string) => void
  className?: string
}

/**
 * Shows signature HTML in its own document, so this site's styles can't make
 * it look better than it is. The sandbox has no allow-scripts: a design can
 * come from a link somebody else made.
 */
export function MailFrame({ html, title, dark, xray, font = 'Arial, sans-serif', padding = 0, selected, onPick, className }: Props) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(120)
  const [ready, setReady] = useState(false)
  const [shell] = useState(
    () =>
      `<!DOCTYPE html><html lang="en-AU"><head><meta charset="utf-8"><title>${title.replace(/[<&]/g, '')}</title><style id="s"></style></head><body></body></html>`,
  )
  const pick = useRef(onPick)
  useEffect(() => {
    pick.current = onPick
  }, [onPick])

  const measure = useCallback(() => {
    const body = ref.current?.contentDocument?.body
    if (body) setHeight(Math.ceil(body.getBoundingClientRect().height))
  }, [])

  useEffect(() => {
    const doc = ref.current?.contentDocument
    if (!ready || !doc?.body) return
    const style = doc.getElementById('s')
    if (style)
      style.textContent = `html{overflow-x:auto;overflow-y:hidden}body{margin:0;padding:${padding}px;display:flow-root;font:14px/1.5 ${font};color:${dark ? '#e6e7ea' : '#222'};background:${dark ? DARK_PAGE : '#fff'};transition:background .2s}p{margin:0 0 14px}${xray ? XRAY : ''}${onPick ? EDIT : ''}`
    if (doc.body.dataset.html !== html) {
      doc.body.innerHTML = html
      doc.body.dataset.html = html
    }
    for (const el of doc.querySelectorAll('[data-on]')) el.removeAttribute('data-on')
    if (selected) doc.querySelector(`[data-b="${CSS.escape(selected)}"]`)?.setAttribute('data-on', '')
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(doc.body)
    for (const img of doc.images) img.addEventListener('load', measure)
    const click = (event: MouseEvent) => {
      event.preventDefault()
      const id = (event.target as Element).closest?.('[data-b]')?.getAttribute('data-b')
      if (id) pick.current?.(id)
    }
    doc.addEventListener('click', click)
    return () => {
      observer.disconnect()
      doc.removeEventListener('click', click)
    }
  }, [html, dark, xray, font, padding, selected, ready, measure, onPick])

  return (
    <iframe
      ref={(el) => {
        ref.current = el
        // A server-rendered frame can finish loading before React attaches onLoad.
        if (el?.contentDocument?.getElementById('s')) setReady(true)
      }}
      title={title}
      sandbox="allow-same-origin"
      srcDoc={shell}
      onLoad={() => setReady(true)}
      tabIndex={-1}
      style={{ height }}
      className={cn('block w-full border-0', className)}
    />
  )
}
