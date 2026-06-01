/**
 * Drizzle schema (Postgres). Two groups of tables:
 *
 * 1. better-auth core tables (`user`, `session`, `account`, `verification`,
 *    `jwks`) — these mirror better-auth's expected Drizzle schema for v1.x with
 *    the email/password + jwt plugins. They are passed to the drizzle adapter
 *    in `src/auth/auth.ts`. Regenerate with `pnpm dlx @better-auth/cli generate`
 *    if the better-auth version changes.
 * 2. App tables (`user_profile`, `card`, `review`) for the SR trainer.
 */
import {
  boolean,
  integer,
  pgTable,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core"

/* ------------------------------ better-auth ------------------------------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
})

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})

/** Key store for the jwt plugin (signs the bearer tokens the web app uses). */
export const jwks = pgTable("jwks", {
  id: text("id").primaryKey(),
  publicKey: text("public_key").notNull(),
  privateKey: text("private_key").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
})

/* --------------------------------- app ------------------------------------ */

/** Per-user gamification stats. Rank is derived from `xp` (see shared/deriveRank). */
export const userProfile = pgTable("user_profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  xp: integer("xp").notNull().default(0),
  cardsMastered: integer("cards_mastered").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
})

/** A generated flashcard with its inlined spaced-repetition state. */
export const card = pgTable("card", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  topic: text("topic").notNull(),
  difficulty: integer("difficulty").notNull(),
  prompt: text("prompt").notNull(),
  referenceSolution: text("reference_solution").notNull(),
  gradingCriteria: text("grading_criteria").notNull(),
  // SR state (see src/lib/srs.ts)
  stepIndex: integer("step_index").notNull().default(-1),
  easeFactor: real("ease_factor").notNull().default(2.5),
  dueAt: timestamp("due_at"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  lastReviewedAt: timestamp("last_reviewed_at"),
})

/** Review log. A submission creates a `pending` row; feedback finalizes it. */
export const review = pgTable("review", {
  id: uuid("id").primaryKey().defaultRandom(),
  cardId: uuid("card_id")
    .notNull()
    .references(() => card.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  submittedCode: text("submitted_code").notNull(),
  isCorrect: boolean("is_correct"),
  feedback: text("feedback"),
  quality: integer("quality"),
  gradedRationale: text("graded_rationale"),
  xpAwarded: integer("xp_awarded").notNull().default(0),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
})

export const schema = {
  user,
  session,
  account,
  verification,
  jwks,
  userProfile,
  card,
  review,
}
