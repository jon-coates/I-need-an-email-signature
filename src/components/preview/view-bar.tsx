'use client'

import { cn } from 'cn'
import { useId } from 'react'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

/** One surface for everything that changes how a preview is shown. */
export function ViewBar({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('bg-background flex w-full flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-xl border p-1.5', className)}
      {...props}
    />
  )
}

export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
}: {
  label: string
  options: readonly { id: T; name: string; icon?: React.ComponentType<{ className?: string }> }[]
  value: T
  onChange: (id: T) => void
  className?: string
}) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={label} className={cn('bg-muted flex rounded-lg p-[3px]', className)}>
      {options.map(({ id, name: text, icon: Icon }) => (
        <label
          key={id}
          className="text-muted-foreground hover:text-foreground has-checked:bg-background has-checked:text-foreground has-focus-visible:ring-ring/50 relative flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 text-[0.8125rem] font-medium whitespace-nowrap has-checked:shadow-sm has-focus-visible:ring-[3px]"
        >
          <input
            type="radio"
            name={name}
            value={id}
            checked={value === id}
            onChange={() => onChange(id)}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
          {Icon && <Icon className="size-3.5" />} {text}
        </label>
      ))}
    </div>
  )
}

export function ViewSwitch({ label, checked, onChange }: { label: string; checked: boolean; onChange: (on: boolean) => void }) {
  const id = useId()
  return (
    <span className="flex h-8 items-center gap-2">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="cursor-pointer text-[0.8125rem] whitespace-nowrap">
        {label}
      </Label>
    </span>
  )
}
