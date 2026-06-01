import { ThemeToggle } from "@/components/theme-toggle"

export default function Page() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4">
      <h1 className="font-heading text-3xl font-bold tracking-tight">zenx</h1>
      <p className="text-sm text-muted-foreground">
        Monorepo boilerplate. Start building.
      </p>
      <ThemeToggle />
    </main>
  )
}
