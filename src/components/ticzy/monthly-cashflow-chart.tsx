import * as React from "react"
import {
  IconChartArea,
  IconChartBar,
  IconChevronDown,
} from "@tabler/icons-react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  formatPeriodLabel,
  formatRupiah,
  getAvailableMonthPeriods,
  type AccountId,
  type PeriodId,
  type TiczyTransaction,
} from "@/data/ticzy-data"

const chartConfig = {
  pemasukan: {
    label: "Pemasukan",
    color: "#C0F0CA",
  },
  pengeluaran: {
    label: "Pengeluaran",
    color: "#FEC2C2",
  },
} satisfies ChartConfig

function formatCompactAxis(value: number): string {
  if (value === 0) return "0"
  if (value >= 1_000_000) {
    const jt = value / 1_000_000
    return `${Number.isInteger(jt) ? jt : jt.toFixed(1)}jt`
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}rb`
  }
  return String(value)
}

interface MonthlyCashflowChartProps {
  transactions: TiczyTransaction[]
  selectedAccount: AccountId
  selectedPeriod: PeriodId
  embedded?: boolean
  chartModeOverride?: "bar" | "area"
}

export function MonthlyCashflowChart({
  transactions,
  selectedAccount,
  selectedPeriod,
  embedded = false,
  chartModeOverride,
}: MonthlyCashflowChartProps) {
  const [internalChartMode, setChartMode] = React.useState<"bar" | "area">(
    "bar"
  )
  const chartMode = chartModeOverride ?? internalChartMode
  const [collapsedOnMobile, setCollapsedOnMobile] = React.useState(false)

  const periodLabel = formatPeriodLabel(selectedPeriod)

  const chartData = React.useMemo(() => {
    if (selectedPeriod === "semua") {
      const monthPeriods = getAvailableMonthPeriods(
        transactions,
        selectedAccount
      )
      return monthPeriods.map((period) => {
        let pemasukan = 0
        let pengeluaran = 0

        for (const tx of transactions) {
          if (tx.accountId === selectedAccount && tx.periodId === period.id) {
            if (tx.type === "income") pemasukan += tx.amount
            else pengeluaran += tx.amount
          }
        }

        return {
          label: period.label,
          pemasukan,
          pengeluaran,
        }
      })
    }

    const dayMap = new Map<
      string,
      { label: string; pemasukan: number; pengeluaran: number }
    >()

    for (const tx of transactions) {
      if (
        tx.accountId === selectedAccount &&
        tx.periodId === selectedPeriod
      ) {
        const shortLabel = tx.dateLabel.replace(" 2026", "")
        const existing = dayMap.get(tx.dateIso) ?? {
          label: shortLabel,
          pemasukan: 0,
          pengeluaran: 0,
        }
        if (tx.type === "income") existing.pemasukan += tx.amount
        else existing.pengeluaran += tx.amount
        dayMap.set(tx.dateIso, existing)
      }
    }

    return Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val)
  }, [transactions, selectedAccount, selectedPeriod])

  const tooltipContent = (
    <ChartTooltipContent
      indicator="dot"
      formatter={(value, name) => (
        <div className="flex flex-1 items-center justify-between gap-4">
          <span className="text-muted-foreground capitalize">
            {name === "pemasukan" ? "Pemasukan" : "Pengeluaran"}
          </span>
          <span className="font-mono font-semibold tabular-nums text-foreground">
            {formatRupiah(Number(value))}
          </span>
        </div>
      )}
    />
  )

  const chartBody =
    chartData.length === 0 ? (
      <div
        className={`flex h-[150px] items-center justify-center text-xs ${
          embedded ? "text-primary-foreground/70" : "text-muted-foreground"
        }`}
      >
        Belum ada data grafik.
      </div>
    ) : (
      <ChartContainer config={chartConfig} className="h-[150px] w-full">
        {chartMode === "bar" ? (
          <BarChart
            accessibilityLayer
            data={chartData}
            barGap={4}
            margin={{ top: 4, right: 4, left: -18, bottom: 0 }}
          >
            <CartesianGrid
              vertical={false}
              strokeDasharray="3 3"
              stroke={embedded ? "rgba(255,255,255,0.12)" : undefined}
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              tickMargin={6}
              axisLine={false}
              minTickGap={16}
              fontSize={10}
              tick={embedded ? { fill: "rgba(255,255,255,0.72)" } : undefined}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              fontSize={10}
              tickFormatter={formatCompactAxis}
              tick={embedded ? { fill: "rgba(255,255,255,0.72)" } : undefined}
            />
            <ChartTooltip
              cursor={{ fill: "var(--muted)", opacity: 0.35 }}
              content={tooltipContent}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar
              dataKey="pemasukan"
              fill="var(--color-pemasukan)"
              radius={[6, 6, 0, 0]}
            />
            <Bar
              dataKey="pengeluaran"
              fill="var(--color-pengeluaran)"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        ) : (
          <AreaChart
            accessibilityLayer
            data={chartData}
            margin={{ top: 4, right: 4, left: -18, bottom: 0 }}
          >
            <defs>
              <linearGradient id="fillPemasukan" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-pemasukan)"
                  stopOpacity={0.75}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-pemasukan)"
                  stopOpacity={0.05}
                />
              </linearGradient>
              <linearGradient id="fillPengeluaran" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-pengeluaran)"
                  stopOpacity={0.75}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-pengeluaran)"
                  stopOpacity={0.05}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              vertical={false}
              strokeDasharray="3 3"
              stroke={embedded ? "rgba(255,255,255,0.12)" : undefined}
            />
            <XAxis
              dataKey="label"
              tickLine={false}
              tickMargin={6}
              axisLine={false}
              minTickGap={16}
              fontSize={10}
              tick={embedded ? { fill: "rgba(255,255,255,0.72)" } : undefined}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              fontSize={10}
              tickFormatter={formatCompactAxis}
              tick={embedded ? { fill: "rgba(255,255,255,0.72)" } : undefined}
            />
            <ChartTooltip cursor={false} content={tooltipContent} />
            <ChartLegend content={<ChartLegendContent />} />
            <Area
              dataKey="pemasukan"
              type="monotone"
              fill="url(#fillPemasukan)"
              stroke="var(--color-pemasukan)"
              strokeWidth={2}
            />
            <Area
              dataKey="pengeluaran"
              type="monotone"
              fill="url(#fillPengeluaran)"
              stroke="var(--color-pengeluaran)"
              strokeWidth={2}
            />
          </AreaChart>
        )}
      </ChartContainer>
    )

  if (embedded) {
    return chartBody
  }

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl border border-border/90 bg-card py-0 shadow-xs">
      <CardHeader
        className={`flex flex-row items-center justify-between gap-2 px-4 py-2.5 ${
          collapsedOnMobile ? "md:border-b" : "border-b"
        }`}
      >
        <button
          type="button"
          onClick={() => setCollapsedOnMobile((prev) => !prev)}
          className="flex min-w-0 flex-1 flex-col text-left md:pointer-events-none"
        >
          <CardTitle className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase">
            {selectedPeriod === "semua" ? "ARUS KAS BULANAN" : `ARUS KAS ${periodLabel}`}
          </CardTitle>
          <CardDescription className="text-[11px]">
            {selectedPeriod === "semua"
              ? "Perbandingan per bulan"
              : `Harian pada periode ${periodLabel}`}
          </CardDescription>
        </button>

        <div className="flex items-center gap-1.5">
          <div
            className={`items-center gap-1 rounded-full border border-border bg-muted/50 p-0.5 ${
              collapsedOnMobile ? "hidden md:flex" : "flex"
            }`}
          >
            <Button
              type="button"
              size="icon"
              variant={chartMode === "bar" ? "default" : "ghost"}
              onClick={() => setChartMode("bar")}
              aria-label="Tampilan Bar Chart"
              className="size-6 rounded-full"
            >
              <IconChartBar className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant={chartMode === "area" ? "default" : "ghost"}
              onClick={() => setChartMode("area")}
              aria-label="Tampilan Area Chart"
              className="size-6 rounded-full"
            >
              <IconChartArea className="size-3.5" />
            </Button>
          </div>

          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => setCollapsedOnMobile((prev) => !prev)}
            aria-label={
              collapsedOnMobile
                ? "Tampilkan grafik arus kas"
                : "Sembunyikan grafik arus kas"
            }
            className="size-7 rounded-full md:hidden"
          >
            <IconChevronDown
              className={`size-4 transition-transform duration-200 ${
                collapsedOnMobile ? "" : "rotate-180"
              }`}
            />
          </Button>
        </div>
      </CardHeader>

      <CardContent
        className={`px-3 pt-3 pb-2.5 ${
          collapsedOnMobile ? "hidden md:block" : "block"
        }`}
      >
        {chartBody}
      </CardContent>
    </Card>
  )
}
