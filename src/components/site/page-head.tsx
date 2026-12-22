export function PageHead({ title, lead, children }: { title: string; lead: string; children?: React.ReactNode }) {
  return (
    <div className="wrap grid gap-5 pt-14 pb-12 md:pt-20 md:pb-16">
      <h1 className="max-w-[18ch] text-4xl leading-[1.05] font-semibold md:text-6xl">{title}</h1>
      <p className="text-muted-foreground max-w-[58ch] text-lg leading-relaxed">{lead}</p>
      {children}
    </div>
  )
}
