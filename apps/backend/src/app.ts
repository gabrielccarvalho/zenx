import Fastify, { type FastifyInstance } from "fastify"

import { healthRoutes } from "./routes/health.js"

/**
 * Builds and configures a Fastify instance without starting it. Keeping wiring
 * here (separate from `listen`) makes the app importable for tests and scripts.
 */
export function buildApp(): FastifyInstance {
  const app = Fastify({ logger: true })

  app.register(healthRoutes)

  return app
}
