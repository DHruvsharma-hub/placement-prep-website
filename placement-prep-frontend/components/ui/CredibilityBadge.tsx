import { Badge } from "./Badge"

export function CredibilityBadge({ score = 0 }: { score: number }) {
  let tier = "Newcomer"
  let variant: "default" | "secondary" | "success" | "warning" = "secondary"
  
  if (score > 100) {
    tier = "Top Contributor"
    variant = "success"
  } else if (score > 50) {
    tier = "Trusted Senior"
    variant = "default"
  } else if (score > 20) {
    tier = "Contributor"
    variant = "warning"
  }

  return (
    <div className="flex items-center gap-2">
      <Badge variant={variant}>{tier}</Badge>
      <span className="text-xs text-slate-500 font-medium">{score} pts</span>
    </div>
  )
}
