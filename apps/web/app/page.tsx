"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { getToken } from "@/lib/auth-client"

export default function Page() {
  const router = useRouter()

  useEffect(() => {
    router.replace(getToken() ? "/practice" : "/login")
  }, [router])

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-2">
      <h1 className="font-heading text-3xl font-bold tracking-tight">zenx</h1>
      <p className="text-sm text-muted-foreground">Loading…</p>
    </main>
  )
}
