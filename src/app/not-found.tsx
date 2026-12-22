import Link from 'next/link'
import { Wordmark } from '@/components/site/logo'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="wrap grid min-h-dvh content-center justify-items-start gap-6">
      <Wordmark />
      <h1 className="text-5xl font-semibold">This page isn’t here</h1>
      <p className="text-muted-foreground max-w-[44ch] text-lg">
        The link may be old or mistyped. If you were opening a signature, ask for the whole link again.
      </p>
      <Button asChild size="lg">
        <Link href="/">Go to the home page</Link>
      </Button>
    </main>
  )
}
