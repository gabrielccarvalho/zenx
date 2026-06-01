/**
 * Singleton Drizzle client backed by a node-postgres pool. Import `db` anywhere
 * a query is needed; the schema is attached so relational helpers and types
 * are available.
 */
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import { env } from "../config.js"
import { schema } from "./schema.js"

const pool = new Pool({ connectionString: env.DATABASE_URL })

export const db = drizzle(pool, { schema })

export type Db = typeof db
