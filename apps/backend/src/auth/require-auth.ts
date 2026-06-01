/**
 * Fastify preHandler that authenticates a request via better-auth (cookie or
 * `Authorization: Bearer` token), rejects unauthenticated requests with 401,
 * attaches the user to `request.user`, and lazily ensures the user has a
 * gamification profile row.
 */
import { fromNodeHeaders } from "better-auth/node"
import type { FastifyReply, FastifyRequest } from "fastify"

import { db } from "../db/client.js"
import { userProfile } from "../db/schema.js"
import { auth, type AuthUser } from "./auth.js"

declare module "fastify" {
  interface FastifyRequest {
    user?: AuthUser
  }
}

export async function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(request.headers),
  })

  if (!session) {
    // Returning the reply stops Fastify's lifecycle before the route handler.
    return reply.code(401).send({ error: "Unauthorized" })
  }

  request.user = session.user
  await db
    .insert(userProfile)
    .values({ userId: session.user.id })
    .onConflictDoNothing()
}

/** Returns the authenticated user id; throws if used without `requireAuth`. */
export function getUserId(request: FastifyRequest): string {
  if (!request.user) throw new Error("requireAuth must run before getUserId")
  return request.user.id
}
