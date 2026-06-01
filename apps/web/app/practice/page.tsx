"use client"

import {
  RANK_THRESHOLDS,
  type Feedback,
  type FeedbackResponse,
  type NextCardResponse,
  type ProfileResponse,
  type SubmitResponse,
} from "@workspace/shared"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useState } from "react"

import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Progress } from "@workspace/ui/components/progress"
import { Textarea } from "@workspace/ui/components/textarea"

import { RankBadge } from "@/components/rank-badge"
import { ThemeToggle } from "@/components/theme-toggle"
import { ApiError, apiFetch } from "@/lib/api"
import { authClient, clearToken, getToken } from "@/lib/auth-client"

const FEEDBACK_LABELS: Record<Feedback, string> = {
  "very-hard": "Very hard",
  hard: "Hard",
  normal: "Normal",
  easy: "Easy",
  "very-easy": "Very easy",
}

type Phase = "loading" | "answering" | "graded" | "reviewed"

export default function PracticePage() {
  const router = useRouter()
  const [phase, setPhase] = useState<Phase>("loading")
  const [profile, setProfile] = useState<ProfileResponse | null>(null)
  const [card, setCard] = useState<NextCardResponse["card"] | null>(null)
  const [code, setCode] = useState("")
  const [graded, setGraded] = useState<SubmitResponse | null>(null)
  const [reviewed, setReviewed] = useState<FeedbackResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        clearToken()
        router.push("/login")
        return
      }
      setError(err instanceof Error ? err.message : "Something went wrong")
    },
    [router]
  )

  const refreshProfile = useCallback(async () => {
    try {
      setProfile(await apiFetch<ProfileResponse>("/me"))
    } catch (err) {
      handleError(err)
    }
  }, [handleError])

  const loadNext = useCallback(async () => {
    setPhase("loading")
    setError(null)
    setGraded(null)
    setReviewed(null)
    setCode("")
    try {
      const { card } = await apiFetch<NextCardResponse>("/cards/next")
      setCard(card)
      setPhase("answering")
    } catch (err) {
      handleError(err)
    }
  }, [handleError])

  useEffect(() => {
    if (!getToken()) {
      router.push("/login")
      return
    }
    void refreshProfile()
    void loadNext()
  }, [router, refreshProfile, loadNext])

  async function submit() {
    if (!card || code.trim().length === 0) return
    setBusy(true)
    setError(null)
    try {
      const result = await apiFetch<SubmitResponse>(
        `/cards/${card.id}/submit`,
        {
          method: "POST",
          body: JSON.stringify({ code }),
        }
      )
      setGraded(result)
      setPhase("graded")
    } catch (err) {
      handleError(err)
    } finally {
      setBusy(false)
    }
  }

  async function sendFeedback(feedback: Feedback) {
    if (!card || !graded) return
    setBusy(true)
    setError(null)
    try {
      const result = await apiFetch<FeedbackResponse>(
        `/cards/${card.id}/feedback`,
        {
          method: "POST",
          body: JSON.stringify({ reviewId: graded.reviewId, feedback }),
        }
      )
      setReviewed(result)
      setPhase("reviewed")
      await refreshProfile()
    } catch (err) {
      handleError(err)
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    await authClient.signOut().catch(() => undefined)
    clearToken()
    router.push("/login")
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-4 sm:py-10">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="font-heading text-xl font-bold tracking-tight">
            zenx
          </h1>
          {profile && <RankBadge rank={profile.rank} />}
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" onClick={signOut}>
            Sign out
          </Button>
        </div>
      </header>

      {profile && <RankProgress profile={profile} />}

      {error && (
        <Card className="border-destructive">
          <CardContent className="py-4 text-sm text-destructive">
            {error}
          </CardContent>
        </Card>
      )}

      {phase === "loading" && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Preparing your next challenge…
          </CardContent>
        </Card>
      )}

      {card && phase !== "loading" && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{card.topic}</Badge>
              <Badge variant="outline">difficulty {card.difficulty}/5</Badge>
            </div>
            <CardTitle className="mt-2 text-base leading-relaxed font-normal whitespace-pre-wrap">
              {card.prompt}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              className="min-h-48 font-mono text-sm"
              placeholder="Write your solution here…"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={phase !== "answering" || busy}
              spellCheck={false}
            />
          </CardContent>
          <CardFooter className="flex-col items-stretch gap-4">
            {phase === "answering" && (
              <Button
                onClick={submit}
                disabled={busy || code.trim().length === 0}
              >
                {busy ? "Checking…" : "Submit answer"}
              </Button>
            )}

            {graded && phase === "graded" && (
              <GradePanel
                graded={graded}
                onFeedback={sendFeedback}
                busy={busy}
              />
            )}

            {reviewed && phase === "reviewed" && (
              <ReviewedPanel reviewed={reviewed} onNext={loadNext} />
            )}
          </CardFooter>
        </Card>
      )}
    </main>
  )
}

function RankProgress({ profile }: { profile: ProfileResponse }) {
  const floor = RANK_THRESHOLDS[profile.rank]
  const ceil = profile.xpForNextRank
  const pct =
    ceil === null
      ? 100
      : Math.min(100, ((profile.xp - floor) / (ceil - floor)) * 100)
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{profile.xp} XP</span>
        <span>
          {ceil === null
            ? "Max rank reached"
            : `${ceil - profile.xp} XP to ${profile.nextRank}`}
        </span>
      </div>
      <Progress value={pct} />
    </div>
  )
}

function GradePanel({
  graded,
  onFeedback,
  busy,
}: {
  graded: SubmitResponse
  onFeedback: (f: Feedback) => void
  busy: boolean
}) {
  return (
    <div className="flex w-full flex-col gap-3">
      <div
        className={
          graded.isCorrect
            ? "text-sm font-medium text-emerald-600 dark:text-emerald-400"
            : "text-sm font-medium text-destructive"
        }
      >
        {graded.isCorrect ? "Correct ✓" : "Not quite ✗"}
      </div>
      <p className="text-sm text-muted-foreground">{graded.rationale}</p>
      <div className="flex flex-col gap-2">
        <span className="text-xs text-muted-foreground">
          {graded.isCorrect ? "How easy was it?" : "How hard was it?"}
        </span>
        <div className="flex flex-wrap gap-2">
          {graded.feedbackOptions.map((f) => (
            <Button
              key={f}
              variant="outline"
              disabled={busy}
              onClick={() => onFeedback(f)}
            >
              {FEEDBACK_LABELS[f]}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}

function ReviewedPanel({
  reviewed,
  onNext,
}: {
  reviewed: FeedbackResponse
  onNext: () => void
}) {
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="text-sm">
        <span className="font-medium">+{reviewed.xpAwarded} XP</span>
        {reviewed.mastered
          ? " — card mastered and retired! 🎉"
          : reviewed.dueAt
            ? ` — back for review ${new Date(reviewed.dueAt).toLocaleString()}.`
            : ""}
      </p>
      <Button onClick={onNext}>Next card</Button>
    </div>
  )
}
