/**
 * XP awards for finalized reviews. Rank derivation itself lives in
 * `@workspace/shared` (`deriveRank`) so the web app can render ranks without
 * importing backend code; this module only computes how much XP a review earns.
 */

/** Base XP per SM-2 quality grade (0–5). Failing grades earn little/none. */
const XP_BY_QUALITY: readonly number[] = [0, 2, 5, 10, 15, 20]

/** Bonus XP granted the moment a card is mastered (retired). */
export const MASTERY_BONUS = 25

/** Difficulty 1–5 → multiplier 1.0–1.5, rewarding harder cards. */
export function difficultyMultiplier(difficulty: number): number {
  const d = Math.min(Math.max(difficulty, 1), 5)
  return 1 + (d - 1) * 0.125
}

/** XP awarded for one finalized review, including any mastery bonus. */
export function xpForReview(
  quality: number,
  difficulty: number,
  mastered: boolean
): number {
  const base = XP_BY_QUALITY[quality] ?? 0
  const earned = Math.round(base * difficultyMultiplier(difficulty))
  return earned + (mastered ? MASTERY_BONUS : 0)
}
