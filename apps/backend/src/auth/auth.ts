/**
 * better-auth instance: email/password auth backed by the Drizzle/Postgres
 * adapter, with the jwt + bearer plugins so the web app can authenticate
 * cross-origin API calls with an `Authorization: Bearer <token>` header.
 *
 * The handler is mounted under `/api/auth/*` in `src/app.ts`.
 */
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { bearer, jwt } from "better-auth/plugins"

import { env } from "../config.js"
import { db } from "../db/client.js"
import { schema } from "../db/schema.js"

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  basePath: "/api/auth",
  trustedOrigins: [env.WEB_ORIGIN],
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true },
  plugins: [jwt(), bearer()],
})

export type AuthUser = (typeof auth.$Infer.Session)["user"]
