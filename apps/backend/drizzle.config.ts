import { defineConfig } from "drizzle-kit"

/**
 * drizzle-kit config for migrations. Reads DATABASE_URL directly (not via
 * src/config.ts) so `db:generate` works without the full app environment.
 */
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgres://localhost:5432/zenx",
  },
})
