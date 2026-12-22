'use client'

import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Hint } from './tips'

interface Props {
  /** Lets the preview find the field for what was clicked. */
  name?: string
  label: string
  value: string
  onChange: (value: string) => void
  hint?: React.ReactNode
  error?: string
  long?: boolean
  type?: string
  placeholder?: string
  autoComplete?: string
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  maxLength?: number
}

export function Field({ name, label, value, onChange, hint, error, long, ...rest }: Props) {
  const id = useId()
  const shared = {
    id,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-e` : hint ? `${id}-h` : undefined,
  }
  return (
    <div className="grid gap-1.5" data-field={name}>
      <Label htmlFor={id}>{label}</Label>
      {long ? <Textarea {...shared} rows={3} placeholder={rest.placeholder} maxLength={rest.maxLength} /> : <Input {...shared} {...rest} />}
      {error && (
        <p id={`${id}-e`} className="text-fix text-[0.8125rem] leading-snug">
          {error}
        </p>
      )}
      {hint && <Hint id={`${id}-h`}>{hint}</Hint>}
    </div>
  )
}
