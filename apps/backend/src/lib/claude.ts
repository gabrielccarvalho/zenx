/**
 * Claude-backed flashcard generation and answer grading. Uses the Anthropic
 * SDK with structured outputs (`messages.parse` + Zod) so responses are
 * validated JSON, and prompt caching on the stable system prompts.
 *
 * The Anthropic client is injectable so routes/tests can pass a stub instead of
 * hitting the API.
 */
import Anthropic from "@anthropic-ai/sdk"
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod"
import type { Topic } from "@workspace/shared"
import { z } from "zod"

import { env } from "../config.js"

/** Minimal surface we depend on, so tests can supply a stub. */
export interface ClaudeClient {
  messages: {
    parse: Anthropic["messages"]["parse"]
  }
}

let defaultClient: Anthropic | undefined

function getClient(): ClaudeClient {
  defaultClient ??= new Anthropic({ apiKey: env.ANTHROPIC_API_KEY })
  return defaultClient
}

/* ------------------------------ generation -------------------------------- */

const GeneratedCard = z.object({
  prompt: z.string(),
  referenceSolution: z.string(),
  gradingCriteria: z.string(),
})
export type GeneratedCard = z.infer<typeof GeneratedCard>

const GENERATION_SYSTEM = `You are an expert coding instructor building spaced-repetition flashcards for learners studying TypeScript and React.

Generate a single, self-contained coding problem. Rules:
- Target exactly the requested topic and difficulty (1 = absolute beginner, 5 = expert).
- "prompt" is the problem statement shown to the learner. State precisely what to implement, including the expected function/component name and signature, and any constraints. Do NOT include the solution.
- "referenceSolution" is a correct, idiomatic solution.
- "gradingCriteria" lists the concrete properties a correct answer must satisfy (behavior, signature, edge cases), used later to grade a submission.
- Keep problems answerable in a short code snippet (a single function or small component).`

const difficultyLabel = (d: number): string =>
  ["", "absolute beginner", "beginner", "intermediate", "advanced", "expert"][
    Math.min(Math.max(d, 1), 5)
  ]!

/** Generates a new flashcard targeting a topic + difficulty (1–5). */
export async function generateCard(
  args: { topic: Topic; difficulty: number },
  client: ClaudeClient = getClient()
): Promise<GeneratedCard> {
  const response = await client.messages.parse({
    model: env.ANTHROPIC_MODEL,
    max_tokens: 2048,
    thinking: { type: "disabled" },
    system: [
      {
        type: "text",
        text: GENERATION_SYSTEM,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Generate one ${difficultyLabel(args.difficulty)} (difficulty ${args.difficulty}/5) ${args.topic} problem.`,
      },
    ],
    output_config: { format: zodOutputFormat(GeneratedCard) },
  })

  if (!response.parsed_output) {
    throw new Error("Card generation returned no structured output")
  }
  return response.parsed_output
}

/* -------------------------------- grading --------------------------------- */

const Grade = z.object({
  isCorrect: z.boolean(),
  rationale: z.string(),
})
export type Grade = z.infer<typeof Grade>

const GRADING_SYSTEM = `You are grading a learner's solution to a coding problem.

Decide whether the submission correctly solves the problem per the grading criteria. Be fair but rigorous: accept any approach that meets the criteria (not only one that matches the reference), and reject submissions that are incomplete, don't compile/run, or miss required behavior or edge cases.

"isCorrect" is your verdict. "rationale" is a concise (1–3 sentence) explanation the learner will read — point out the specific reason it passed or failed.`

/** Grades a submitted answer against the card's reference + criteria. */
export async function gradeAnswer(
  args: {
    prompt: string
    referenceSolution: string
    gradingCriteria: string
    submittedCode: string
  },
  client: ClaudeClient = getClient()
): Promise<Grade> {
  const response = await client.messages.parse({
    model: env.ANTHROPIC_MODEL,
    max_tokens: 1024,
    thinking: { type: "disabled" },
    system: [
      {
        type: "text",
        text: GRADING_SYSTEM,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Problem:\n${args.prompt}\n\nGrading criteria:\n${args.gradingCriteria}\n\nReference solution:\n${args.referenceSolution}\n\nLearner's submission:\n${args.submittedCode}`,
      },
    ],
    output_config: { format: zodOutputFormat(Grade) },
  })

  if (!response.parsed_output) {
    throw new Error("Grading returned no structured output")
  }
  return response.parsed_output
}
