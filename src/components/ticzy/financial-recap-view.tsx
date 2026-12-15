import * as React from "react"
import {
  IconArrowDown,
  IconArrowUp,
  IconReportAnalytics,
  IconScale,
} from "@tabler/icons-react"

import { MonthlyCashflowChart } from "@/components/ticzy/monthly-cashflow-chart"
import { PeriodFilter } from "@/components/ticzy/period-filter"
import { getCategoryVisual } from "@/components/ticzy/transaction-item-row"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ACCOUNTS,
  formatRupiah,
  type AccountId,
  type CategoryKey,
  type PeriodId,
  type TiczyTransaction,
} from "@/data/ticzy-data"

const CATEGORY_LABELS: Record<CategoryKey, string> = {
  food: "Makanan & Minuman",
  coffee: "Cafe/Resto",
  gym: "Olahraga & Gym",
  transport: "Transportasi",
  bills: "Tagihan",
  shopping: "Belanja",
  salary: "Gaji / Pemasukan",
  other: "Lainnya",
}

interface FinancialRecapViewProps {
  allTransactions: TiczyTransaction[]
  periodTransactions: TiczyTransaction[]
  monthPeriods: { id: string; label: string }[]
  selectedAccount: AccountId
  selectedPeriod: PeriodId
  onSelectPeriod: (period: PeriodId) => void
}

export function FinancialRecapView({
  allTransactions,
  periodTransactions,
  monthPeriods,
  selectedAccount,
  selectedPeriod,
  onSelectPeriod,
}: FinancialRecapViewProps) {
  const accountLabel =
    ACCOUNTS.find((a) => a.id === selectedAccount)?.label ?? "PRIBADI"

  const { totalIncome, totalExpense, netBalance, savingRate } =
    React.useMemo(() => {
      let income = 0
      let expense = 0
      for (const tx of periodTransactions) {
        if (tx.type === "income") income += tx.amount
        else expense += tx.amount
      }
      const net = income - expense
      const rate = income > 0 ? Math.round((net / income) * 100) : 0
      return {
        totalIncome: income,
        totalExpense: expense,
        netBalance: net,
        savingRate: rate,
      }
    }, [periodTransactions])

  const topExpenses = React.useMemo(() => {
    return periodTransactions
      .filter((tx) => tx.type === "expense")
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5)
  }, [periodTransactions])

  const topCategories = React.useMemo(() => {
    const map = new Map<CategoryKey, number>()
    for (const tx of periodTransactions) {
      if (tx.type === "expense") {
        map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount)
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
  }, [periodTransactions])

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IconReportAnalytics className="size-4 text-primary" />
          <h2 className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            RECAP KEUANGAN
          </h2>
          <Badge
            variant="secondary"
            className="h-5 rounded-full px-2.5 text-[10px] font-bold"
          >
            {accountLabel}
          </Badge>
        </div>

        <Badge variant="outline" className="h-6 rounded-full px-2.5 text-[11px]">
          {periodTransactions.length} transaksi
        </Badge>
      </div>

      {/* Period Filter */}
      <PeriodFilter
        monthPeriods={monthPeriods}
        selectedPeriod={selectedPeriod}
        onSelectPeriod={onSelectPeriod}
      />

      {/* 3 Key Metric Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="gap-0 rounded-xl border border-border/70 bg-card py-0 shadow-none">
          <CardContent className="flex flex-col gap-1 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
              <IconArrowDown className="size-3.5" />
              <span>TOTAL PEMASUKAN</span>
            </div>
            <span className="text-lg font-bold tabular-nums text-foreground">
              {formatRupiah(totalIncome)}
            </span>
          </CardContent>
        </Card>

        <Card className="gap-0 rounded-xl border border-border/70 bg-card py-0 shadow-none">
          <CardContent className="flex flex-col gap-1 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
              <IconArrowUp className="size-3.5" />
              <span>TOTAL PENGELUARAN</span>
            </div>
            <span className="text-lg font-bold tabular-nums text-foreground">
              {formatRupiah(totalExpense)}
            </span>
          </CardContent>
        </Card>

        <Card className="gap-0 rounded-xl border-0 bg-primary py-0 text-primary-foreground shadow-xs">
          <CardContent className="flex flex-col gap-1 p-3.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-primary-foreground/80">
              <span className="flex items-center gap-1.5">
                <IconScale className="size-3.5" />
                <span>SELISIH BERSIH</span>
              </span>
              {totalIncome > 0 && (
                <span className="rounded-full bg-primary-foreground/15 px-2 py-0.5 text-[10px]">
                  {savingRate}%
                </span>
              )}
            </div>
            <span className="text-lg font-bold tabular-nums">
              {formatRupiah(netBalance, true)}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Cashflow Chart */}
      <MonthlyCashflowChart
        transactions={allTransactions}
        selectedAccount={selectedAccount}
        selectedPeriod={selectedPeriod}
      />

      {/* Top Categories & Largest Expenses */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="gap-0 overflow-hidden rounded-xl border border-border/70 bg-card py-0 shadow-none">
          <CardHeader className="border-b px-4 py-2.5">
            <CardTitle className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              KATEGORI PENGELUARAN TERATAS
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border/50 p-0">
            {topCategories.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                Belum ada pengeluaran pada periode ini.
              </div>
            ) : (
              topCategories.map(([cat, total]) => {
                const visual = getCategoryVisual(cat)
                const pct =
                  totalExpense > 0
                    ? Math.round((total / totalExpense) * 100)
                    : 0
                return (
                  <div
                    key={cat}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex size-7 items-center justify-center rounded-full ${visual.bg}`}
                      >
                        {visual.icon}
                      </div>
                      <span className="text-xs font-medium text-foreground">
                        {CATEGORY_LABELS[cat] ?? cat}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-muted-foreground tabular-nums">
                        {pct}%
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-foreground">
                        {formatRupiah(total)}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>

        <Card className="gap-0 overflow-hidden rounded-xl border border-border/70 bg-card py-0 shadow-none">
          <CardHeader className="border-b px-4 py-2.5">
            <CardTitle className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              PENGELUARAN TERBESAR
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border/50 p-0">
            {topExpenses.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted-foreground">
                Belum ada pengeluaran pada periode ini.
              </div>
            ) : (
              topExpenses.map((tx) => {
                const visual = getCategoryVisual(tx.category)
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex size-7 shrink-0 items-center justify-center rounded-full ${visual.bg}`}
                      >
                        {visual.icon}
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-xs font-medium text-foreground">
                          {tx.title}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {tx.dateLabel}
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                      -{formatRupiah(tx.amount)}
                    </span>
                  </div>
                )
              })
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
