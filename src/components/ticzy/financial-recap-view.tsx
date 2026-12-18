import * as React from "react"
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconScale,
} from "@tabler/icons-react"

import { MonthlyCashflowChart } from "@/components/ticzy/monthly-cashflow-chart"
import { PeriodFilter } from "@/components/ticzy/period-filter"
import { getCategoryVisual } from "@/components/ticzy/transaction-item-row"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ACCOUNTS,
  CATEGORY_LABELS,
  formatRupiah,
  type AccountId,
  type CategoryKey,
  type PeriodId,
  type TiczyTransaction,
} from "@/data/ticzy-data"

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
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-3.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card px-3.5 py-2.5 shadow-xs sm:px-4">
        <h2 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
          Rekap Keuangan
        </h2>

        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
            {periodTransactions.length.toLocaleString("id-ID")} transaksi
          </span>
          <Badge
            variant="secondary"
            className="h-5 rounded-full px-2.5 text-[10px] font-semibold tracking-wide uppercase"
          >
            {accountLabel}
          </Badge>
        </div>
      </div>

      {/* Period Filter */}
      <PeriodFilter
        monthPeriods={monthPeriods}
        selectedPeriod={selectedPeriod}
        onSelectPeriod={onSelectPeriod}
      />

      {/* Unified Compact Metrics Card */}
      <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardContent className="p-0">
          <div className="grid grid-cols-2 divide-x divide-border/60">
            <div className="flex min-w-0 flex-col gap-0.5 px-3.5 py-2.5 sm:px-4 sm:py-3">
              <div className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
                <IconArrowDownLeft className="size-3.5 shrink-0" />
                <span className="truncate">Pemasukan</span>
              </div>
              <span className="truncate text-sm font-bold tabular-nums text-foreground sm:text-base">
                {formatRupiah(totalIncome)}
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-0.5 px-3.5 py-2.5 sm:px-4 sm:py-3">
              <div className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-rose-600 uppercase dark:text-rose-400">
                <IconArrowUpRight className="size-3.5 shrink-0" />
                <span className="truncate">Pengeluaran</span>
              </div>
              <span className="truncate text-sm font-bold tabular-nums text-foreground sm:text-base">
                {formatRupiah(totalExpense)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/25 px-3.5 py-2 sm:px-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
              <IconScale className="size-3.5 shrink-0 text-primary" />
              <span>Selisih Bersih</span>
              {totalIncome > 0 && (
                <span className="rounded-full bg-primary/12 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-primary">
                  {savingRate}%
                </span>
              )}
            </div>
            <span
              className={`text-sm font-bold tabular-nums ${
                netBalance >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formatRupiah(netBalance, true)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Cashflow Chart */}
      <MonthlyCashflowChart
        transactions={allTransactions}
        selectedAccount={selectedAccount}
        selectedPeriod={selectedPeriod}
      />

      {/* Top Categories & Largest Expenses */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <Card className="gap-0 overflow-hidden rounded-xl border border-border/70 bg-card py-0 shadow-none">
          <CardHeader className="border-b px-3.5 py-2">
            <CardTitle className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              KATEGORI TERATAS
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border/50 p-0">
            {topCategories.length === 0 ? (
              <div className="py-5 text-center text-xs text-muted-foreground">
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
                    className="flex items-center justify-between gap-2 px-3.5 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex size-7 shrink-0 items-center justify-center rounded-full ${visual.bg}`}
                      >
                        {visual.icon}
                      </div>
                      <span className="truncate text-xs font-medium text-foreground">
                        {CATEGORY_LABELS[cat] ?? cat}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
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
          <CardHeader className="border-b px-3.5 py-2">
            <CardTitle className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              PENGELUARAN TERBESAR
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border/50 p-0">
            {topExpenses.length === 0 ? (
              <div className="py-5 text-center text-xs text-muted-foreground">
                Belum ada pengeluaran pada periode ini.
              </div>
            ) : (
              topExpenses.map((tx) => {
                const visual = getCategoryVisual(tx.category)
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2"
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
