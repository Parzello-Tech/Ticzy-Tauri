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
  const monthPeriods = PERIODS.filter((p) => p.id !== "semua")
  const allPeriod = PERIODS.find((p) => p.id === "semua")!

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="h-3.5 w-1 rounded-full bg-foreground" />
        <h2 className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase">
          PERIODE
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {monthPeriods.map((period) => {
          const active = selectedPeriod === period.id
          return (
            <Button
              key={period.id}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              onClick={() => onSelectPeriod(period.id)}
              className="h-7 shrink-0 rounded-full px-3 text-[11px] font-semibold tracking-wider uppercase"
            >
              {period.label}
            </Button>
          )
        })}

        <span className="mx-0.5 h-4 w-px shrink-0 bg-border" />

        <Button
          type="button"
          size="sm"
          variant={selectedPeriod === allPeriod.id ? "default" : "outline"}
          onClick={() => onSelectPeriod(allPeriod.id)}
          className="h-7 shrink-0 rounded-full px-3 text-[11px] font-semibold tracking-wider uppercase"
        >
          {allPeriod.label}
        </Button>
      </div>
    </section>
  )
}
