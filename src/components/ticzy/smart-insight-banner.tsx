import {
  IconChevronRight,
  IconSparkles,
  IconTrendingDown,
} from "@tabler/icons-react"

import { Card, CardContent } from "@/components/ui/card"

interface SmartInsightBannerProps {
  isDeficit: boolean
  onClick?: () => void
}

export function SmartInsightBanner({
  isDeficit,
  onClick,
}: SmartInsightBannerProps) {
  return (
    <Card
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault()
          onClick?.()
        }
      }}
      className="cursor-pointer rounded-2xl border border-border/90 bg-card shadow-xs transition-colors hover:bg-accent/50"
    >
      <CardContent className="flex items-center justify-between gap-3 p-3.5 sm:px-4">
        <div className="flex items-center gap-3">
          <div
            className={
              isDeficit
                ? "flex size-9 shrink-0 items-center justify-center rounded-full border border-foreground/15 bg-rose-200/90 text-rose-950"
                : "flex size-9 shrink-0 items-center justify-center rounded-full border border-foreground/15 bg-emerald-200/90 text-emerald-950"
            }
          >
            {isDeficit ? (
              <IconTrendingDown className="size-4" />
            ) : (
              <IconSparkles className="size-4" />
            )}
          </div>
          <p className="text-xs font-medium leading-relaxed text-foreground sm:text-sm">
            {isDeficit
              ? "Pengeluaranmu melebihi pemasukan bulan ini. Cek Smart Insight untuk rincian."
              : "Keuanganmu dalam kondisi surplus bulan ini. Cek Smart Insight untuk analisis."}
          </p>
        </div>

        <IconChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </CardContent>
    </Card>
  )
}
