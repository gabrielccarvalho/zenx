/**
 * Spaced-repetition scheduling. An SM-2-flavored scheduler over an explicit
 * interval ladder, with a "retire on mastery" twist: once a card reaches the
 * max interval and is rated easy again, it is dropped from rotation forever.
 *
 * Pure module (no I/O) so it is trivially unit-testable; the routes own
 * persistence and pass plain state in/out.
 */
import type { Feedback } from "@workspace/shared"

export const HOUR = 60 * 60 * 1000
export const DAY = 24 * HOUR

/** Review intervals by step. The last entry is the "max interval". */
export const LADDER: readonly number[] = [
  2 * HOUR,
  8 * HOUR,
  DAY,
  3 * DAY,
  7 * DAY,
]
export const LAST_STEP = LADDER.length - 1

export const DEFAULT_EASE = 2.5
export const MIN_EASE = 1.3
export const MAX_EASE = 3.0

/** Persisted scheduling state for a single card. `stepIndex === -1` = brand new. */
export interface SrsState {
  stepIndex: number
  easeFactor: number
}

/** Result of grading one review, ready to persist back onto the card. */
export interface SrsResult {
  stepIndex: number
  easeFactor: number
  status: "active" | "mastered"
  /** Next due time, or `null` when the card is mastered (retired). */
  dueAt: Date | null
}

/**
 * Maps (correctness, self-rating) to an SM-2 quality grade 0–5. `pass = q >= 3`.
 * The feedback options are constrained per correctness by `feedbackOptionsFor`,
 * so the cross combinations (e.g. correct + "very-hard") never reach here; the
 * defaults keep the function total regardless.
 */
export function qualityFromFeedback(
  isCorrect: boolean,
  feedback: Feedback
): number {
  if (isCorrect) {
    switch (feedback) {
      case "very-easy":
        return 5
      case "easy":
        return 4
      default:
        return 3 // "normal"
    }
  }
  switch (feedback) {
    case "very-hard":
      return 0
    case "hard":
      return 1
    default:
      return 2 // "normal"
  }
}

/** SM-2 ease-factor update, clamped to [MIN_EASE, MAX_EASE]. */
function updateEase(ease: number, quality: number): number {
  const delta = 0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)
  return Math.min(MAX_EASE, Math.max(MIN_EASE, ease + delta))
}

/** Interval for a step, clamped into range (satisfies noUncheckedIndexedAccess). */
function intervalFor(stepIndex: number): number {
  const i = Math.min(Math.max(stepIndex, 0), LAST_STEP)
  return LADDER[i] ?? LADDER[LAST_STEP] ?? DAY
}

/**
 * Grade one review and compute the next schedule.
 *
 * - Fail (`q < 3`): demote one step, re-show after the first interval.
 * - Pass (`q >= 3`): advance one step; if already at the max step and rated
 *   easy/very-easy (`q >= 4`), retire the card (mastered, no further reviews).
 */
export function gradeReview(
  state: SrsState,
  quality: number,
  now: Date = new Date()
): SrsResult {
  const easeFactor = updateEase(state.easeFactor, quality)

  if (quality < 3) {
    const stepIndex = Math.max(0, state.stepIndex - 1)
    return {
      stepIndex,
      easeFactor,
      status: "active",
      dueAt: new Date(now.getTime() + intervalFor(0)),
    }
  }

  if (state.stepIndex >= LAST_STEP && quality >= 4) {
    return {
      stepIndex: state.stepIndex,
      easeFactor,
      status: "mastered",
      dueAt: null,
    }
  }

  const stepIndex = Math.min(state.stepIndex + 1, LAST_STEP)
  return {
    stepIndex,
    easeFactor,
    status: "active",
    dueAt: new Date(now.getTime() + intervalFor(stepIndex)),
  }
}
