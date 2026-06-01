/**
 * Validated environment configuration. Parsed once at import; throws early with
 * a clear message if a required variable is missing. Imported by runtime
 * modules (db, auth, claude) but NOT by the pure logic in `src/lib`, so unit
 * tests stay free of environment requirements.
 */
import { z } from "zod"

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  ANTHROPIC_API_KEY: z.string().min(1),
  ANTHROPIC_MODEL: z.string().min(1).default("claude-sonnet-4-6"),
  BETTER_AUTH_SECRET: z.string().min(1),
  /** Public URL the backend is reached at (used by better-auth). */
  BETTER_AUTH_URL: z.string().min(1).default("http://localhost:3001"),
  /** Web origin allowed by CORS. */
  WEB_ORIGIN: z.string().min(1).default("http://localhost:3000"),
  PORT: z.coerce.number().default(3001),
  HOST: z.string().min(1).default("0.0.0.0"),
})

const parsed = schema.safeParse(process.env)

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
    .join("\n")
  throw new Error(
    `Invalid backend environment configuration:\n${issues}\n` +
      `See apps/backend/.env.example for the required variables.`
  )
}

export const env = parsed.data
