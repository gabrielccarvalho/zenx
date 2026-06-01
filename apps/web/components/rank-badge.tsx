import type { Rank } from "@workspace/shared"

import { Badge } from "@workspace/ui/components/badge"

const RANK_META: Record<Rank, { label: string; className: string }> = {
  iron: {
    label: "Iron",
    className: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-300",
  },
  silver: {
    label: "Silver",
    className: "bg-slate-400/20 text-slate-600 dark:text-slate-300",
  },
  gold: {
    label: "Gold",
    className: "bg-amber-400/20 text-amber-700 dark:text-amber-300",
  },
  platinum: {
    label: "Platinum",
    className: "bg-cyan-400/20 text-cyan-700 dark:text-cyan-300",
  },
  diamond: {
    label: "Diamond",
    className: "bg-sky-400/20 text-sky-700 dark:text-sky-300",
  },
  legend: {
    label: "Legend",
    className: "bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-300",
  },
  claude: { label: "Claude", className: "bg-primary/15 text-primary" },
}

/** Renders a colored rank chip. */
function RankBadge({ rank }: { rank: Rank }) {
  const meta = RANK_META[rank]
  return (
    <Badge variant="secondary" className={meta.className}>
      {meta.label}
    </Badge>
  )
}

export { RankBadge }
