/**
 * Cross-app contracts shared between `@workspace/web` and `@workspace/backend`.
 * Define API request/response shapes and domain types here so both ends stay
 * in sync. This file is the package's single entry point (see `exports` in
 * package.json).
 */

/** Response shape for the backend's `GET /health` endpoint. */
export interface HealthResponse {
  status: "ok"
  /** ISO-8601 timestamp of when the check ran. */
  timestamp: string
  /** Backend service name. */
  service: string
}
