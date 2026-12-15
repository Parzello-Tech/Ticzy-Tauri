import { Button } from "@/components/ui/button"
import { PERIODS, type PeriodId } from "@/data/ticzy-data"

interface PeriodFilterProps {
  selectedPeriod: PeriodId
  onSelectPeriod: (period: PeriodId) => void
}

export function PeriodFilter({
  selectedPeriod,
  onSelectPeriod,
}: PeriodFilterProps) {
  const mainPeriods = PERIODS.filter((p) => p.id !== "semua")
  const allPeriod = PERIODS.find((p) => p.id === "semua")!

  return (
    <section className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <h2 className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          PERIODE
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-xl bg-muted/60 p-1">
        {mainPeriods.map((period) => {
          const active = selectedPeriod === period.id
          return (
            <Button
              key={period.id}
              type="button"
              size="sm"
              variant={active ? "default" : "ghost"}
              onClick={() => onSelectPeriod(period.id)}
              className={`h-7 shrink-0 rounded-lg px-2.5 text-[11px] font-semibold tracking-wider uppercase ${
                active
                  ? "shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {period.label}
            </Button>
          )
        })}

        <span className="mx-0.5 h-4 w-px shrink-0 bg-border" />

        <Button
          type="button"
          size="sm"
          variant={selectedPeriod === allPeriod.id ? "default" : "ghost"}
          onClick={() => onSelectPeriod(allPeriod.id)}
          className={`h-7 shrink-0 rounded-lg px-2.5 text-[11px] font-semibold tracking-wider uppercase ${
            selectedPeriod === allPeriod.id
              ? "shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {allPeriod.label}
        </Button>
      </div>
    </section>
  )
}
