import * as React from "react"
import { IconChevronRight, IconX } from "@tabler/icons-react"

import { PeriodFilter } from "@/components/ticzy/period-filter"
import {
  getCategoryVisual,
  TransactionItemRow,
} from "@/components/ticzy/transaction-item-row"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ACCOUNTS,
  formatRupiah,
  type AccountId,
  type CategoryKey,
  type PeriodId,
  type TiczyTransaction,
  type TransactionType,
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

interface CategoryViewProps {
  transactions: TiczyTransaction[]
  monthPeriods: { id: string; label: string }[]
  selectedAccount: AccountId
  selectedPeriod: PeriodId
  onSelectPeriod: (period: PeriodId) => void
  onSelectTitle?: (title: string) => void
  onEdit?: (tx: TiczyTransaction) => void
  onDelete?: (tx: TiczyTransaction) => void
}

export function CategoryView({
  transactions,
  monthPeriods,
  selectedAccount,
  selectedPeriod,
  onSelectPeriod,
  onSelectTitle,
  onEdit,
  onDelete,
}: CategoryViewProps) {
  const [txType, setTxType] = React.useState<TransactionType>("expense")
  const [activeCategory, setActiveCategory] =
    React.useState<CategoryKey | null>(null)

  const accountLabel =
    ACCOUNTS.find((a) => a.id === selectedAccount)?.label ?? "PRIBADI"

  const filteredByType = React.useMemo(() => {
    return transactions.filter((tx) => tx.type === txType)
  }, [transactions, txType])

  const grandTotal = React.useMemo(() => {
    return filteredByType.reduce((sum, tx) => sum + tx.amount, 0)
  }, [filteredByType])

  const categorySummaries = React.useMemo(() => {
    const map = new Map<
      CategoryKey,
      { category: CategoryKey; total: number; count: number }
    >()

    for (const tx of filteredByType) {
      const existing = map.get(tx.category) ?? {
        category: tx.category,
        total: 0,
        count: 0,
      }
      existing.total += tx.amount
      existing.count += 1
      map.set(tx.category, existing)
    }

    return Array.from(map.values()).sort((a, b) => b.total - a.total)
  }, [filteredByType])

  const selectedCategoryItems = React.useMemo(() => {
    if (!activeCategory) return []
    return filteredByType
      .filter((tx) => tx.category === activeCategory)
      .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
  }, [filteredByType, activeCategory])

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            RINGKASAN KATEGORI
          </h2>
          <Badge variant="secondary" className="h-5 rounded-full px-2.5 text-[10px] font-bold">
            {accountLabel}
          </Badge>
        </div>

        {/* Type Switcher */}
        <div className="flex items-center gap-1 rounded-xl bg-muted/60 p-1">
          <Button
            type="button"
            size="sm"
            variant={txType === "expense" ? "default" : "ghost"}
            onClick={() => {
              setTxType("expense")
              setActiveCategory(null)
            }}
            className="h-7 rounded-lg px-3 text-[11px] font-semibold"
          >
            Pengeluaran
          </Button>
          <Button
            type="button"
            size="sm"
            variant={txType === "income" ? "default" : "ghost"}
            onClick={() => {
              setTxType("income")
              setActiveCategory(null)
            }}
            className="h-7 rounded-lg px-3 text-[11px] font-semibold"
          >
            Pemasukan
          </Button>
        </div>
      </div>

      {/* Period Filter */}
      <PeriodFilter
        monthPeriods={monthPeriods}
        selectedPeriod={selectedPeriod}
        onSelectPeriod={onSelectPeriod}
      />

      {/* Total Summary Card */}
      <Card className="gap-0 rounded-2xl border-0 bg-primary py-0 text-primary-foreground shadow-sm">
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-semibold tracking-[0.14em] text-primary-foreground/75 uppercase">
              TOTAL {txType === "expense" ? "PENGELUARAN" : "PEMASUKAN"}
            </span>
            <span className="text-2xl font-bold tabular-nums">
              {formatRupiah(grandTotal)}
            </span>
          </div>
          <Badge
            variant="secondary"
            className="rounded-full border-0 bg-primary-foreground/15 px-3 py-1 text-xs font-semibold text-primary-foreground"
          >
            {categorySummaries.length} kategori
          </Badge>
        </CardContent>
      </Card>

      {/* Category Cards Grid */}
      {categorySummaries.length === 0 ? (
        <Card className="rounded-xl border border-dashed py-0">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Belum ada transaksi{" "}
            {txType === "expense" ? "pengeluaran" : "pemasukan"} pada periode
            ini.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {categorySummaries.map((item) => {
            const visual = getCategoryVisual(item.category)
            const label = CATEGORY_LABELS[item.category] ?? item.category
            const percentage =
              grandTotal > 0 ? Math.round((item.total / grandTotal) * 100) : 0
            const isSelected = activeCategory === item.category

            return (
              <Card
                key={item.category}
                onClick={() =>
                  setActiveCategory(isSelected ? null : item.category)
                }
                className={`cursor-pointer gap-0 rounded-xl border py-0 shadow-none transition-colors ${
                  isSelected
                    ? "border-primary bg-primary/5"
                    : "border-border/70 bg-card hover:bg-muted/40"
                }`}
              >
                <CardContent className="flex flex-col gap-2.5 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex size-9 shrink-0 items-center justify-center rounded-full ${visual.bg}`}
                      >
                        {visual.icon}
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {label}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {item.count} transaksi • {percentage}%
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span className="text-sm font-bold tabular-nums text-foreground">
                        {formatRupiah(item.total)}
                      </span>
                      <IconChevronRight
                        className={`size-4 text-muted-foreground transition-transform ${
                          isSelected ? "rotate-90 text-primary" : ""
                        }`}
                      />
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${Math.max(percentage, 4)}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Selected Category Transactions Drawer/Section */}
      {activeCategory && (
        <Card className="gap-0 overflow-hidden rounded-xl border border-border/80 bg-card py-0 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between border-b px-4 py-2.5">
            <CardTitle className="text-xs font-bold tracking-wider uppercase">
              {CATEGORY_LABELS[activeCategory]} ({selectedCategoryItems.length})
            </CardTitle>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => setActiveCategory(null)}
              aria-label="Tutup rincian kategori"
              className="size-7 rounded-full"
            >
              <IconX className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-border/50 p-0">
            {selectedCategoryItems.map((tx) => (
              <TransactionItemRow
                key={tx.id}
                transaction={tx}
                onRowClick={(item) => onSelectTitle?.(item.title)}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </CardContent>
        </Card>
      )}
    </section>
  )
}
