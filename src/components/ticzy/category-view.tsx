import * as React from "react"
import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconChevronRight,
  IconScale,
} from "@tabler/icons-react"

import { getCategoryVisual } from "@/components/ticzy/transaction-item-row"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import {
  ACCOUNTS,
  ALL_CATEGORIES,
  CATEGORY_BAR_COLORS,
  CATEGORY_LABELS,
  formatRupiah,
  type AccountId,
  type CategoryKey,
  type TiczyTransaction,
} from "@/data/ticzy-data"

interface CategoryViewProps {
  transactions: TiczyTransaction[]
  selectedAccount: AccountId
  onSelectCategory: (category: CategoryKey) => void
}

export function CategoryView({
  transactions,
  selectedAccount,
  onSelectCategory,
}: CategoryViewProps) {
  const accountLabel =
    ACCOUNTS.find((a) => a.id === selectedAccount)?.label ?? "PRIBADI"

  const { totalExpense, totalIncome, netBalance, savingRate } =
    React.useMemo(() => {
      let income = 0
      let expense = 0
      for (const tx of transactions) {
        if (tx.type === "income") income += tx.amount
        else expense += tx.amount
      }
      const net = income - expense
      const rate = income > 0 ? Math.round((net / income) * 100) : 0
      return {
        totalExpense: expense,
        totalIncome: income,
        netBalance: net,
        savingRate: rate,
      }
    }, [transactions])

  const categorySummaries = React.useMemo(() => {
    const map = new Map<
      CategoryKey,
      {
        category: CategoryKey
        expenseTotal: number
        incomeTotal: number
        count: number
      }
    >()

    for (const cat of ALL_CATEGORIES) {
      map.set(cat.id, {
        category: cat.id,
        expenseTotal: 0,
        incomeTotal: 0,
        count: 0,
      })
    }

    for (const tx of transactions) {
      const existing = map.get(tx.category) ?? {
        category: tx.category,
        expenseTotal: 0,
        incomeTotal: 0,
        count: 0,
      }
      if (tx.type === "income") existing.incomeTotal += tx.amount
      else existing.expenseTotal += tx.amount
      existing.count += 1
      map.set(tx.category, existing)
    }

    return Array.from(map.values()).sort((a, b) => {
      const diff = b.expenseTotal + b.incomeTotal - (a.expenseTotal + a.incomeTotal)
      if (diff !== 0) return diff
      return b.count - a.count
    })
  }, [transactions])

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card px-3.5 py-2.5 shadow-xs sm:px-4">
        <h2 className="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
          Ringkasan Kategori
        </h2>

        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
            {transactions.length.toLocaleString("id-ID")} transaksi
          </span>
          <Badge
            variant="secondary"
            className="h-5 rounded-full px-2.5 text-[10px] font-semibold tracking-wide uppercase"
          >
            {accountLabel}
          </Badge>
        </div>
      </div>

      {/* Total Summary Card */}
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

      {/* Combined All-Categories Stacked Progress Card (Pengeluaran & Pemasukan separated) */}
      {categorySummaries.length > 0 && (totalExpense > 0 || totalIncome > 0) && (
        <Card className="gap-0 rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="flex flex-col gap-4 p-4">
            <span className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
              SEMUA KATEGORI
            </span>

            {/* Pengeluaran Stacked Bar */}
            {totalExpense > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    Pengeluaran
                  </span>
                  <span className="font-bold tabular-nums text-foreground">
                    {formatRupiah(totalExpense)}
                  </span>
                </div>

                <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                  {categorySummaries
                    .filter((item) => item.expenseTotal > 0)
                    .map((item) => {
                      const widthPct = (item.expenseTotal / totalExpense) * 100
                      const label =
                        CATEGORY_LABELS[item.category] ?? item.category
                      return (
                        <div
                          key={`exp-${item.category}`}
                          title={`${label}: ${formatRupiah(item.expenseTotal)} (${Math.round(widthPct)}%)`}
                          className={`h-full transition-all first:rounded-l-full last:rounded-r-full ${CATEGORY_BAR_COLORS[item.category]}`}
                          style={{ width: `${widthPct}%` }}
                        />
                      )
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {categorySummaries
                    .filter((item) => item.expenseTotal > 0)
                    .map((item) => {
                      const pct = Math.round(
                        (item.expenseTotal / totalExpense) * 100
                      )
                      const label =
                        CATEGORY_LABELS[item.category] ?? item.category
                      return (
                        <div
                          key={`exp-leg-${item.category}`}
                          className="flex items-center gap-1.5 text-[11px]"
                        >
                          <span
                            className={`size-2 shrink-0 rounded-full ${CATEGORY_BAR_COLORS[item.category]}`}
                          />
                          <span className="text-muted-foreground">{label}</span>
                          <span className="font-semibold tabular-nums text-foreground">
                            {pct}%
                          </span>
                        </div>
                      )
                    })}
                </div>
              </div>
            )}

            {/* Pemasukan Stacked Bar */}
            {totalIncome > 0 && (
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Pemasukan
                  </span>
                  <span className="font-bold tabular-nums text-foreground">
                    {formatRupiah(totalIncome)}
                  </span>
                </div>

                <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
                  {categorySummaries
                    .filter((item) => item.incomeTotal > 0)
                    .map((item) => {
                      const widthPct = (item.incomeTotal / totalIncome) * 100
                      const label =
                        CATEGORY_LABELS[item.category] ?? item.category
                      return (
                        <div
                          key={`inc-${item.category}`}
                          title={`${label}: ${formatRupiah(item.incomeTotal)} (${Math.round(widthPct)}%)`}
                          className={`h-full transition-all first:rounded-l-full last:rounded-r-full ${CATEGORY_BAR_COLORS[item.category]}`}
                          style={{ width: `${widthPct}%` }}
                        />
                      )
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {categorySummaries
                    .filter((item) => item.incomeTotal > 0)
                    .map((item) => {
                      const pct = Math.round(
                        (item.incomeTotal / totalIncome) * 100
                      )
                      const label =
                        CATEGORY_LABELS[item.category] ?? item.category
                      return (
                        <div
                          key={`inc-leg-${item.category}`}
                          className="flex items-center gap-1.5 text-[11px]"
                        >
                          <span
                            className={`size-2 shrink-0 rounded-full ${CATEGORY_BAR_COLORS[item.category]}`}
                          />
                          <span className="text-muted-foreground">{label}</span>
                          <span className="font-semibold tabular-nums text-foreground">
                            {pct}%
                          </span>
                        </div>
                      )
                    })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Category Cards Grid */}
      {categorySummaries.length === 0 ? (
        <Card className="rounded-xl border border-dashed py-0">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Belum ada transaksi pada buku ini.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {categorySummaries.map((item) => {
            const visual = getCategoryVisual(item.category)
            const label = CATEGORY_LABELS[item.category] ?? item.category
            const expensePct =
              totalExpense > 0
                ? Math.round((item.expenseTotal / totalExpense) * 100)
                : 0
            const incomePct =
              totalIncome > 0
                ? Math.round((item.incomeTotal / totalIncome) * 100)
                : 0

            return (
              <Card
                key={item.category}
                onClick={() => onSelectCategory(item.category)}
                className="cursor-pointer gap-0 rounded-xl border border-border/70 bg-card py-0 shadow-none transition-colors hover:bg-muted/40"
              >
                <CardContent className="flex flex-col gap-2.5 p-2.5 sm:gap-3 sm:p-3.5">
                  <div className="flex items-center justify-between gap-1.5 sm:gap-2">
                    <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                      <div
                        className={`flex size-8 shrink-0 items-center justify-center rounded-full sm:size-9 ${visual.bg}`}
                      >
                        {visual.icon}
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-xs font-semibold text-foreground sm:text-sm">
                          {label}
                        </span>
                        <span className="text-[10px] text-muted-foreground sm:text-[11px]">
                          {item.count} transaksi
                        </span>
                      </div>
                    </div>

                    <IconChevronRight className="size-3.5 shrink-0 text-muted-foreground sm:size-4" />
                  </div>

                  {/* 2 Progress Bars: Pengeluaran & Pemasukan */}
                  <div className="flex flex-col gap-2">
                    {/* Pengeluaran Bar */}
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px]">
                        <span className="truncate font-medium text-rose-600 dark:text-rose-400">
                          Keluar ({expensePct}%)
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums text-foreground">
                          {formatRupiah(item.expenseTotal)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-rose-500 transition-all dark:bg-rose-400"
                          style={{
                            width:
                              item.expenseTotal > 0
                                ? `${Math.max(expensePct, 4)}%`
                                : "0%",
                          }}
                        />
                      </div>
                    </div>

                    {/* Pemasukan Bar */}
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px]">
                        <span className="truncate font-medium text-emerald-600 dark:text-emerald-400">
                          Masuk ({incomePct}%)
                        </span>
                        <span className="shrink-0 font-semibold tabular-nums text-foreground">
                          {formatRupiah(item.incomeTotal)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all dark:bg-emerald-400"
                          style={{
                            width:
                              item.incomeTotal > 0
                                ? `${Math.max(incomePct, 4)}%`
                                : "0%",
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </section>
  )
}
