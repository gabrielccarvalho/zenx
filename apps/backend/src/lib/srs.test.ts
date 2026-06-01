import { describe, expect, it } from "vitest"

import {
  DEFAULT_EASE,
  gradeReview,
  LADDER,
  LAST_STEP,
  qualityFromFeedback,
} from "./srs.js"

describe("qualityFromFeedback", () => {
  it("maps every feedback option to its SM-2 quality", () => {
    // Incorrect branch (failing grades, q < 3)
    expect(qualityFromFeedback(false, "very-hard")).toBe(0)
    expect(qualityFromFeedback(false, "hard")).toBe(1)
    expect(qualityFromFeedback(false, "normal")).toBe(2)
    // Correct branch (passing grades, q >= 3)
    expect(qualityFromFeedback(true, "normal")).toBe(3)
    expect(qualityFromFeedback(true, "easy")).toBe(4)
    expect(qualityFromFeedback(true, "very-easy")).toBe(5)
  })
})

describe("gradeReview", () => {
  const now = new Date("2026-06-01T00:00:00.000Z")
  const newCard = { stepIndex: -1, easeFactor: DEFAULT_EASE }

  it("advances a new card to step 0 on a pass", () => {
    const r = gradeReview(newCard, 3, now)
    expect(r.stepIndex).toBe(0)
    expect(r.status).toBe("active")
    expect(r.dueAt?.getTime()).toBe(now.getTime() + LADDER[0]!)
  })

  it("climbs the ladder on successive passes", () => {
    let state = { ...newCard }
    for (let step = 0; step <= LAST_STEP; step++) {
      const r = gradeReview(state, 3, now)
      expect(r.stepIndex).toBe(step)
      expect(r.dueAt?.getTime()).toBe(now.getTime() + LADDER[step]!)
      state = { stepIndex: r.stepIndex, easeFactor: r.easeFactor }
    }
  })

  it("demotes one step and re-shows soon on a fail", () => {
    const r = gradeReview({ stepIndex: 3, easeFactor: DEFAULT_EASE }, 1, now)
    expect(r.stepIndex).toBe(2)
    expect(r.status).toBe("active")
    expect(r.dueAt?.getTime()).toBe(now.getTime() + LADDER[0]!)
  })

  it("never demotes below step 0", () => {
    const r = gradeReview({ stepIndex: 0, easeFactor: DEFAULT_EASE }, 0, now)
    expect(r.stepIndex).toBe(0)
  })

  it("retires the card when an easy pass lands at the max step", () => {
    const r = gradeReview(
      { stepIndex: LAST_STEP, easeFactor: DEFAULT_EASE },
      4,
      now
    )
    expect(r.status).toBe("mastered")
    expect(r.dueAt).toBeNull()
  })

  it("keeps a 'normal' pass at the max step in rotation (not mastered)", () => {
    const r = gradeReview(
      { stepIndex: LAST_STEP, easeFactor: DEFAULT_EASE },
      3,
      now
    )
    expect(r.status).toBe("active")
    expect(r.stepIndex).toBe(LAST_STEP)
    expect(r.dueAt?.getTime()).toBe(now.getTime() + LADDER[LAST_STEP]!)
  })

  it("raises ease on high quality and lowers it on low quality (clamped)", () => {
    const up = gradeReview({ stepIndex: 1, easeFactor: DEFAULT_EASE }, 5, now)
    expect(up.easeFactor).toBeGreaterThan(DEFAULT_EASE)

    const down = gradeReview({ stepIndex: 1, easeFactor: 1.3 }, 0, now)
    expect(down.easeFactor).toBe(1.3) // already at the floor
  })
})
