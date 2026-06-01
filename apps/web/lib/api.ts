"use client"

import { getToken } from "./auth-client"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"

/** Thrown when the API responds with a non-2xx status. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message)
    this.name = "ApiError"
  }
}

/** Fetch the backend with the bearer token attached and JSON parsed. */
export async function apiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const token = getToken()
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  })

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ApiError(
      res.status,
      body.error ?? `Request failed (${res.status})`
    )
  }
  return res.json() as Promise<T>
}
