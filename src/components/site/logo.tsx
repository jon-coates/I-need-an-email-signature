import { cn } from 'cn'

/** The comma that follows “Kind regards” at the end of an email. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn('size-7', className)} aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--canary, #ffd84d)" />
      <path
        d="M16 9.2a5.1 5.1 0 0 0-1.3 10c-.3 1.7-1.5 3.1-3.3 4.1-.5.3-.3 1.1.3 1 5.8-1 9.4-4.7 9.4-10 0-3.100-2.200-5.100-5.100-5.100Z"
        fill="#16181d"
      />
    </svg>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('font-display flex items-center gap-2 text-[1.0625rem] font-semibold tracking-tight whitespace-nowrap', className)}>
      <Mark className="shrink-0" />
      <span className="max-lg:text-[0.9375rem] max-lg:leading-[1.1]">
        I need an <br className="lg:hidden" />
        email signature
      </span>
    </span>
  )
}
