/**
 * Cross-app contracts shared between `@workspace/web` and `@workspace/backend`.
 * Define API request/response shapes and domain types here so both ends stay
 * in sync. This file is the package's single entry point (see `exports` in
 * package.json).
 *
 * Everything here is pure (no runtime dependencies) so it can be imported from
 * both the Fastify backend and React Server/Client Components.
 */

/** Response shape for the backend's `GET /health` endpoint. */
export interface HealthResponse {
  status: "ok"
  /** ISO-8601 timestamp of when the check ran. */
  timestamp: string
  /** Backend service name. */
  service: string
}

/* -------------------------------------------------------------------------- */
/*  Spaced-repetition coding trainer                                          */
/* -------------------------------------------------------------------------- */

/** Topics a flashcard can cover. */
export type Topic = "typescript" | "react"

/** Gamified user ranks, ascending. `claude` is the top rank. */
export type Rank =
  | "iron"
  | "silver"
  | "gold"
  | "platinum"
  | "diamond"
  | "legend"
  | "claude"

/** Self-rating offered when the submitted answer was correct. */
export type CorrectFeedback = "normal" | "easy" | "very-easy"

/** Self-rating offered when the submitted answer was incorrect. */
export type IncorrectFeedback = "very-hard" | "hard" | "normal"

/** Any self-rating. `normal` is shared by both correctness branches. */
export type Feedback = CorrectFeedback | IncorrectFeedback

/** A flashcard as exposed to the client (never includes the reference solution). */
export interface CardDTO {
  id: string
  topic: Topic
  /** Target difficulty, 1 (beginner) … 5 (expert). */
  difficulty: number
  /** The problem statement shown to the user. */
  prompt: string
}

/** `GET /cards/next` response. */
export interface NextCardResponse {
  card: CardDTO
}

/** `POST /cards/:id/submit` body. */
export interface SubmitRequest {
  code: string
}

/** `POST /cards/:id/submit` response: the grade plus the allowed self-ratings. */
export interface SubmitResponse {
  /** Id of the pending review row, echoed back on feedback. */
  reviewId: string
  isCorrect: boolean
  /** Short explanation of why the answer is/ isn't correct. */
  rationale: string
  /** Feedback buttons to show, consistent with `isCorrect`. */
  feedbackOptions: Feedback[]
}

/** `POST /cards/:id/feedback` body. */
export interface FeedbackRequest {
  reviewId: string
  feedback: Feedback
}

/** `POST /cards/:id/feedback` response: the resulting rank/XP and schedule. */
export interface FeedbackResponse {
  rank: Rank
  xpAwarded: number
  totalXp: number
  /** True when the card hit max interval and was retired. */
  mastered: boolean
  /** Next due time (ISO-8601), or `null` when mastered. */
  dueAt: string | null
}

/** `GET /me` response. */
export interface ProfileResponse {
  email: string
  xp: number
  rank: Rank
  /** The rank above the current one, or `null` at `claude`. */
  nextRank: Rank | null
  /** Total XP required to reach `nextRank`, or `null` at `claude`. */
  xpForNextRank: number | null
  cardsMastered: number
  /** Cards still in rotation (not mastered). */
  activeCards: number
}

/* ----------------------------- rank helpers ------------------------------- */

/** All ranks in ascending order. */
export const RANKS: readonly Rank[] = [
  "iron",
  "silver",
  "gold",
  "platinum",
  "diamond",
  "legend",
  "claude",
]

/** Minimum total XP required to hold each rank. Tunable. */
export const RANK_THRESHOLDS: Record<Rank, number> = {
  iron: 0,
  silver: 150,
  gold: 450,
  platinum: 1000,
  diamond: 2200,
  legend: 4500,
  claude: 9000,
}

/** Maps a total XP value to the highest rank it satisfies. */
export function deriveRank(xp: number): Rank {
  let result: Rank = "iron"
  for (const rank of RANKS) {
    if (xp >= RANK_THRESHOLDS[rank]) result = rank
  }
  return result
}

/** The rank immediately above `rank`, or `null` if already at the top. */
export function nextRank(rank: Rank): Rank | null {
  const i = RANKS.indexOf(rank)
  return i >= 0 && i < RANKS.length - 1 ? RANKS[i + 1]! : null
}

/**
 * Target generation difficulty (1–5) for a user at a given rank, so new cards
 * track the user's level. Climbs from beginner (iron) to expert (legend/claude).
 */
export function rankToDifficulty(rank: Rank): number {
  const byRank: Record<Rank, number> = {
    iron: 1,
    silver: 2,
    gold: 2,
    platinum: 3,
    diamond: 4,
    legend: 5,
    claude: 5,
  }
  return byRank[rank]
}

/** Feedback options to present given correctness (mirrors the grade mapping). */
export function feedbackOptionsFor(isCorrect: boolean): Feedback[] {
  return isCorrect
    ? ["normal", "easy", "very-easy"]
    : ["very-hard", "hard", "normal"]
}
