"use client"

import { createAuthClient } from "better-auth/react"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"

const TOKEN_KEY = "zenx_bearer_token"

/**
 * better-auth client pointed at the Fastify backend. The bearer plugin returns
 * a token in the `set-auth-token` response header on sign-in/sign-up; we stash
 * it in localStorage and send it as `Authorization: Bearer` on API calls (see
 * `lib/api.ts`).
 */
export const authClient = createAuthClient({
  baseURL: `${API_URL}/api/auth`,
  fetchOptions: {
    onSuccess: (ctx) => {
      const token = ctx.response.headers.get("set-auth-token")
      if (token) localStorage.setItem(TOKEN_KEY, token)
    },
  },
})

export function getToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(TOKEN_KEY)
}

export function clearToken(): void {
  if (typeof window !== "undefined") localStorage.removeItem(TOKEN_KEY)
}
