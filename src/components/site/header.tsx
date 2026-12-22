'use client'

import { cn } from 'cn'
import { ArrowRight, Menu } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Wordmark } from './logo'

const NAV = [
  { href: '/templates', label: 'Templates' },
  { href: '/guides', label: 'Setup guides' },
  { href: '/learn', label: 'Learn' },
  { href: '/teams', label: 'Teams' },
]

export function Header() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  return (
    <header className="bg-background/90 sticky top-0 z-40 border-b backdrop-blur">
      <div className="wrap flex h-16 items-center gap-8">
        <Link href="/" className="rounded-md">
          <Wordmark />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={path.startsWith(n.href) ? 'page' : undefined}
              className={cn(
                'hover:text-foreground rounded-md px-3 py-2 text-[0.9375rem] whitespace-nowrap',
                path.startsWith(n.href) ? 'text-foreground font-medium' : 'text-muted-foreground',
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button asChild>
            <Link href="/build">
              Build yours <ArrowRight className="max-sm:hidden" />
            </Link>
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Menu">
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent className="p-6" aria-describedby={undefined}>
              <SheetTitle className="text-base">Menu</SheetTitle>
              <nav aria-label="Main" className="grid gap-1">
                {NAV.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className="font-display border-b py-4 text-xl font-medium"
                  >
                    {n.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
