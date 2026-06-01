import cors from "@fastify/cors"
import Fastify, { type FastifyInstance } from "fastify"

import { auth } from "./auth/auth.js"
import { env } from "./config.js"
import { cardRoutes } from "./routes/cards.js"
import { healthRoutes } from "./routes/health.js"

/**
 * Builds and configures a Fastify instance without starting it. Keeping wiring
 * here (separate from `listen`) makes the app importable for tests and scripts.
 */
export function buildApp(): FastifyInstance {
  const app = Fastify({ logger: true })

  // The web app calls the API cross-origin with a bearer token.
  app.register(cors, {
    origin: env.WEB_ORIGIN,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })

  // Delegate every /api/auth/* request to better-auth. We rebuild a Web
  // `Request` from the (already parsed) Fastify request so better-auth's
  // Fetch-style handler can process it.
  app.route({
    method: ["GET", "POST"],
    url: "/api/auth/*",
    async handler(request, reply) {
      const url = new URL(request.url, `http://${request.headers.host}`)
      const headers = new Headers()
      for (const [key, value] of Object.entries(request.headers)) {
        if (value) headers.append(key, value.toString())
      }
      const req = new Request(url.toString(), {
        method: request.method,
        headers,
        body: request.body ? JSON.stringify(request.body) : undefined,
      })
      const response = await auth.handler(req)
      reply.status(response.status)
      response.headers.forEach((value, key) => reply.header(key, value))
      reply.send(response.body ? await response.text() : null)
    },
  })

  app.register(healthRoutes)
  app.register(cardRoutes)

  return app
}
