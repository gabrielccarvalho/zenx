/**
 * The spaced-repetition loop endpoints, all behind `requireAuth`:
 *   GET  /cards/next            → next card (a due review, a pending new card, or a freshly generated one)
 *   POST /cards/:id/submit      → grade a submission, open a pending review
 *   POST /cards/:id/feedback    → finalize the review: schedule the card + award XP/rank
 *   GET  /me                    → profile (xp, rank, progress, counts)
 */
import {
  deriveRank,
  feedbackOptionsFor,
  nextRank,
  RANK_THRESHOLDS,
  rankToDifficulty,
  type CardDTO,
  type FeedbackResponse,
  type NextCardResponse,
  type ProfileResponse,
  type SubmitResponse,
  type Topic,
} from "@workspace/shared"
import { and, asc, count, eq, isNull, lte, sql } from "drizzle-orm"
import type { FastifyInstance, FastifyRequest } from "fastify"
import { z } from "zod"

import { getUserId, requireAuth } from "../auth/require-auth.js"
import { db } from "../db/client.js"
import { card, review, userProfile } from "../db/schema.js"
import { generateCard, gradeAnswer } from "../lib/claude.js"
import { xpForReview } from "../lib/ranking.js"
import { gradeReview, qualityFromFeedback } from "../lib/srs.js"

/** Probability of interleaving a due review when one is available. */
const REVIEW_MIX_RATIO = 0.5

const submitBody = z.object({ code: z.string().min(1) })
const feedbackBody = z.object({
  reviewId: z.string().min(1),
  feedback: z.enum(["very-hard", "hard", "normal", "easy", "very-easy"]),
})

type Card = typeof card.$inferSelect

function toDTO(c: Card): CardDTO {
  return {
    id: c.id,
    topic: c.topic as Topic,
    difficulty: c.difficulty,
    prompt: c.prompt,
  }
}

export async function cardRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", requireAuth)

  app.get("/cards/next", async (request): Promise<NextCardResponse> => {
    const userId = getUserId(request)
    const now = new Date()

    const [due] = await db
      .select()
      .from(card)
      .where(
        and(
          eq(card.userId, userId),
          eq(card.status, "active"),
          lte(card.dueAt, now)
        )
      )
      .orderBy(asc(card.dueAt))
      .limit(1)

    if (due && Math.random() < REVIEW_MIX_RATIO) {
      return { card: toDTO(due) }
    }

    // Reuse an already-generated but unanswered card before spending an API call.
    const [pending] = await db
      .select()
      .from(card)
      .where(
        and(
          eq(card.userId, userId),
          eq(card.status, "active"),
          eq(card.stepIndex, -1),
          isNull(card.dueAt)
        )
      )
      .orderBy(asc(card.createdAt))
      .limit(1)

    if (pending) return { card: toDTO(pending) }
    if (due) return { card: toDTO(due) }

    // Nothing waiting — generate a new card targeting the user's level.
    const rank = deriveRank(await loadProfileXp(userId))
    const difficulty = rankToDifficulty(rank)
    const topic: Topic = Math.random() < 0.5 ? "typescript" : "react"
    const generated = await generateCard({ topic, difficulty })

    const [created] = await db
      .insert(card)
      .values({
        userId,
        topic,
        difficulty,
        prompt: generated.prompt,
        referenceSolution: generated.referenceSolution,
        gradingCriteria: generated.gradingCriteria,
      })
      .returning()

    if (!created) throw new Error("Failed to persist generated card")
    return { card: toDTO(created) }
  })

  app.post(
    "/cards/:id/submit",
    async (
      request: FastifyRequest<{ Params: { id: string } }>,
      reply
    ): Promise<SubmitResponse | undefined> => {
      const userId = getUserId(request)
      const parsed = submitBody.safeParse(request.body)
      if (!parsed.success) {
        return reply
          .code(400)
          .send({ error: "Body must include non-empty `code`" })
      }

      const [target] = await db
        .select()
        .from(card)
        .where(and(eq(card.id, request.params.id), eq(card.userId, userId)))
        .limit(1)
      if (!target) return reply.code(404).send({ error: "Card not found" })

      const grade = await gradeAnswer({
        prompt: target.prompt,
        referenceSolution: target.referenceSolution,
        gradingCriteria: target.gradingCriteria,
        submittedCode: parsed.data.code,
      })

      const [pendingReview] = await db
        .insert(review)
        .values({
          cardId: target.id,
          userId,
          submittedCode: parsed.data.code,
          isCorrect: grade.isCorrect,
          gradedRationale: grade.rationale,
          status: "pending",
        })
        .returning()
      if (!pendingReview) throw new Error("Failed to persist review")

      return {
        reviewId: pendingReview.id,
        isCorrect: grade.isCorrect,
        rationale: grade.rationale,
        feedbackOptions: feedbackOptionsFor(grade.isCorrect),
      }
    }
  )

  app.post(
    "/cards/:id/feedback",
    async (
      request: FastifyRequest<{ Params: { id: string } }>,
      reply
    ): Promise<FeedbackResponse | undefined> => {
      const userId = getUserId(request)
      const parsed = feedbackBody.safeParse(request.body)
      if (!parsed.success) {
        return reply
          .code(400)
          .send({
            error: "Body must include `reviewId` and a valid `feedback`",
          })
      }

      const [pending] = await db
        .select()
        .from(review)
        .where(
          and(
            eq(review.id, parsed.data.reviewId),
            eq(review.userId, userId),
            eq(review.cardId, request.params.id),
            eq(review.status, "pending")
          )
        )
        .limit(1)
      if (!pending)
        return reply.code(404).send({ error: "Pending review not found" })

      const isCorrect = pending.isCorrect ?? false
      if (!feedbackOptionsFor(isCorrect).includes(parsed.data.feedback)) {
        return reply
          .code(400)
          .send({ error: "Feedback is inconsistent with the graded result" })
      }

      const [target] = await db
        .select()
        .from(card)
        .where(and(eq(card.id, request.params.id), eq(card.userId, userId)))
        .limit(1)
      if (!target) return reply.code(404).send({ error: "Card not found" })

      const now = new Date()
      const quality = qualityFromFeedback(isCorrect, parsed.data.feedback)
      const next = gradeReview(
        { stepIndex: target.stepIndex, easeFactor: target.easeFactor },
        quality,
        now
      )
      const mastered = next.status === "mastered"
      const xpAwarded = xpForReview(quality, target.difficulty, mastered)

      await db
        .update(card)
        .set({
          stepIndex: next.stepIndex,
          easeFactor: next.easeFactor,
          dueAt: next.dueAt,
          status: next.status,
          lastReviewedAt: now,
        })
        .where(eq(card.id, target.id))

      await db
        .update(review)
        .set({
          status: "finalized",
          feedback: parsed.data.feedback,
          quality,
          xpAwarded,
        })
        .where(eq(review.id, pending.id))

      const [profile] = await db
        .update(userProfile)
        .set({
          xp: sql`${userProfile.xp} + ${xpAwarded}`,
          cardsMastered: sql`${userProfile.cardsMastered} + ${mastered ? 1 : 0}`,
          updatedAt: now,
        })
        .where(eq(userProfile.userId, userId))
        .returning({ xp: userProfile.xp })

      const totalXp = profile?.xp ?? xpAwarded
      return {
        rank: deriveRank(totalXp),
        xpAwarded,
        totalXp,
        mastered,
        dueAt: next.dueAt ? next.dueAt.toISOString() : null,
      }
    }
  )

  app.get("/me", async (request): Promise<ProfileResponse> => {
    const userId = getUserId(request)
    const [profile] = await db
      .select()
      .from(userProfile)
      .where(eq(userProfile.userId, userId))
      .limit(1)

    const xp = profile?.xp ?? 0
    const rank = deriveRank(xp)
    const nr = nextRank(rank)

    const [counts] = await db
      .select({ active: count() })
      .from(card)
      .where(and(eq(card.userId, userId), eq(card.status, "active")))

    return {
      email: request.user?.email ?? "",
      xp,
      rank,
      nextRank: nr,
      xpForNextRank: nr ? RANK_THRESHOLDS[nr] : null,
      cardsMastered: profile?.cardsMastered ?? 0,
      activeCards: counts?.active ?? 0,
    }
  })
}

async function loadProfileXp(userId: string): Promise<number> {
  const [profile] = await db
    .select({ xp: userProfile.xp })
    .from(userProfile)
    .where(eq(userProfile.userId, userId))
    .limit(1)
  return profile?.xp ?? 0
}
