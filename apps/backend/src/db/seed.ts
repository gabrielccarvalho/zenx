/**
 * Seeds a demo user plus a couple of hand-written cards so the spaced-repetition
 * loop is demoable without calling the Anthropic API. Idempotent: re-running
 * skips the user if it already exists. Run with `pnpm --filter backend db:seed`.
 */
import { eq } from "drizzle-orm"

import { auth } from "../auth/auth.js"
import { card, user, userProfile } from "./schema.js"
import { db } from "./client.js"

const DEMO_EMAIL = "demo@zenx.dev"
const DEMO_PASSWORD = "demo-password-123"

async function main(): Promise<void> {
  let [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, DEMO_EMAIL))
    .limit(1)

  if (!existing) {
    await auth.api.signUpEmail({
      body: {
        email: DEMO_EMAIL,
        password: DEMO_PASSWORD,
        name: "Demo Learner",
      },
    })
    ;[existing] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, DEMO_EMAIL))
      .limit(1)
  }

  if (!existing) throw new Error("Failed to create demo user")
  const userId = existing.id

  await db.insert(userProfile).values({ userId }).onConflictDoNothing()

  await db.insert(card).values([
    {
      userId,
      topic: "typescript",
      difficulty: 1,
      prompt:
        "Write a function `sum(a: number, b: number): number` that returns the sum of its two arguments.",
      referenceSolution:
        "function sum(a: number, b: number): number {\n  return a + b\n}",
      gradingCriteria:
        "Declares a function named `sum` taking two numbers and returning their numeric sum.",
    },
    {
      userId,
      topic: "react",
      difficulty: 2,
      prompt:
        "Write a React component `Counter` that renders a button showing a count and increments it on click (use the `useState` hook).",
      referenceSolution:
        "function Counter() {\n  const [count, setCount] = useState(0)\n  return <button onClick={() => setCount(count + 1)}>{count}</button>\n}",
      gradingCriteria:
        "Defines a `Counter` component using `useState`, renders a button displaying the count, and increments the count on click.",
    },
  ])

  console.log(`Seeded demo user ${DEMO_EMAIL} (${userId}) with 2 cards.`)
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
