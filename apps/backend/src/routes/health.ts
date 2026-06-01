import type { FastifyInstance } from "fastify"

import type { HealthResponse } from "@workspace/shared"

/** Registers `GET /health`, returning a typed {@link HealthResponse}. */
export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", async (): Promise<HealthResponse> => {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      service: "backend",
    }
  })
}
