import { deriveRank, nextRank, RANK_THRESHOLDS } from "@workspace/shared"
import { describe, expect, it } from "vitest"

import { difficultyMultiplier, MASTERY_BONUS, xpForReview } from "./ranking.js"

describe("deriveRank", () => {
  it("returns iron at zero XP", () => {
    expect(deriveRank(0)).toBe("iron")
  })

  it("returns the highest rank whose threshold is satisfied", () => {
    expect(deriveRank(RANK_THRESHOLDS.silver - 1)).toBe("iron")
    expect(deriveRank(RANK_THRESHOLDS.silver)).toBe("silver")
    expect(deriveRank(RANK_THRESHOLDS.gold)).toBe("gold")
    expect(deriveRank(RANK_THRESHOLDS.claude)).toBe("claude")
    expect(deriveRank(RANK_THRESHOLDS.claude + 10_000)).toBe("claude")
  })
})

describe("nextRank", () => {
  it("walks up the ladder and caps at the top", () => {
    expect(nextRank("iron")).toBe("silver")
    expect(nextRank("legend")).toBe("claude")
    expect(nextRank("claude")).toBeNull()
  })
})

describe("xpForReview", () => {
  it("awards more XP for higher quality", () => {
    expect(xpForReview(5, 1, false)).toBeGreaterThan(xpForReview(3, 1, false))
  })

  it("awards nothing for the lowest quality at base difficulty", () => {
    expect(xpForReview(0, 1, false)).toBe(0)
  })

  it("scales with difficulty", () => {
    expect(xpForReview(5, 5, false)).toBeGreaterThan(xpForReview(5, 1, false))
    expect(difficultyMultiplier(5)).toBeCloseTo(1.5)
    expect(difficultyMultiplier(1)).toBe(1)
  })

  it("adds the mastery bonus when a card is mastered", () => {
    expect(xpForReview(4, 1, true)).toBe(
      xpForReview(4, 1, false) + MASTERY_BONUS
    )
  })
})
