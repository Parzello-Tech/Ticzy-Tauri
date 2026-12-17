import * as React from "react"

import { Button } from "@/components/ui/button"
import type { PeriodId } from "@/data/ticzy-data"

interface PeriodFilterProps {
  monthPeriods: { id: string; label: string }[]
  selectedPeriod: PeriodId
  onSelectPeriod: (period: PeriodId) => void
}

export function PeriodFilter({
  monthPeriods,
  selectedPeriod,
  onSelectPeriod,
}: PeriodFilterProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const periodSignature = monthPeriods.map((p) => p.id).join(",")

  React.useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const raf = window.requestAnimationFrame(() => {
      const target = el.querySelector<HTMLElement>(
        `[data-period-id="${selectedPeriod}"]`
      )
      if (target && selectedPeriod !== "semua") {
        target.scrollIntoView({
          behavior: "smooth",
          inline: "end",
          block: "nearest",
        })
      } else {
        el.scrollTo({ left: el.scrollWidth, behavior: "smooth" })
      }
    })
    return () => window.cancelAnimationFrame(raf)
  }, [periodSignature, selectedPeriod])

  return (
    <section className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <h2 className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
          PERIODE
        </h2>
      </div>

      <div
        ref={scrollRef}
        onWheel={(e) => {
          if (e.deltaY !== 0) {
            e.currentTarget.scrollLeft += e.deltaY
          }
        }}
        className="no-scrollbar-mobile flex touch-pan-x items-center gap-1.5 overflow-x-auto pb-1"
      >
        {monthPeriods.map((period, idx) => {
          const active = selectedPeriod === period.id
          const currYear = period.id.slice(0, 4)
          const prevYear =
            idx > 0 ? monthPeriods[idx - 1].id.slice(0, 4) : currYear
          const yearChanged = idx > 0 && currYear !== prevYear

          return (
            <React.Fragment key={period.id}>
              {yearChanged && (
                <span className="mx-0.5 h-5 w-px shrink-0 bg-border" />
              )}
              <Button
                type="button"
                size="sm"
                data-period-id={period.id}
                variant={active ? "default" : "outline"}
                onClick={() => onSelectPeriod(period.id)}
                className={`h-8 shrink-0 rounded-full px-3 text-[11px] font-semibold tracking-wider uppercase ${
                  active
                    ? "border border-primary shadow-sm"
                    : "border-border/80 bg-card text-foreground shadow-xs hover:bg-accent"
                }`}
              >
                {period.label}
              </Button>
            </React.Fragment>
          )
        })}

        {monthPeriods.length > 0 && (
          <span className="mx-0.5 h-5 w-px shrink-0 bg-border" />
        )}

        <Button
          type="button"
          size="sm"
          variant={selectedPeriod === "semua" ? "default" : "outline"}
          onClick={() => onSelectPeriod("semua")}
          className={`h-8 shrink-0 rounded-full px-3 text-[11px] font-semibold tracking-wider uppercase ${
            selectedPeriod === "semua"
              ? "border border-primary shadow-sm"
              : "border-border/80 bg-card text-foreground shadow-xs hover:bg-accent"
          }`}
        >
          SEMUA
        </Button>
      </div>
    </section>
  )
}
