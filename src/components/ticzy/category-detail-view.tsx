import * as React from "react"
import {
  IconArrowLeft,
  IconChevronLeft,
  IconChevronRight,
  IconSearch,
  IconX,
} from "@tabler/icons-react"

import { PeriodFilter } from "@/components/ticzy/period-filter"
import {
  getCategoryVisual,
  TransactionItemRow,
} from "@/components/ticzy/transaction-item-row"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  CATEGORY_LABELS,
  formatRupiah,
  type CategoryKey,
  type PeriodId,
  type TiczyTransaction,
  type TransactionType,
} from "@/data/ticzy-data"

interface CategoryDetailViewProps {
  category: CategoryKey
  transactions: TiczyTransaction[]
  monthPeriods: { id: string; label: string }[]
  selectedPeriod: PeriodId
  onSelectPeriod: (period: PeriodId) => void
  onBack: () => void
  onSelectTitle?: (title: string) => void
  onEdit?: (tx: TiczyTransaction) => void
  onDelete?: (tx: TiczyTransaction) => void
}

export function CategoryDetailView({
  category,
  transactions,
  monthPeriods,
  selectedPeriod,
  onSelectPeriod,
  onBack,
  onSelectTitle,
  onEdit,
  onDelete,
}: CategoryDetailViewProps) {
  const [typeFilter, setTypeFilter] = React.useState<"semua" | TransactionType>(
    "semua"
  )
  const [searchQuery, setSearchQuery] = React.useState("")
  const [currentPage, setCurrentPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(20)

  const categoryTransactions = React.useMemo(() => {
    return transactions
      .filter((tx) => {
        const matchCat = tx.category === category
        const matchType =
          typeFilter === "semua" ? true : tx.type === typeFilter
        const matchPeriod =
          selectedPeriod === "semua" ? true : tx.periodId === selectedPeriod
        return matchCat && matchType && matchPeriod
      })
      .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
  }, [transactions, category, typeFilter, selectedPeriod])

  const searchedTransactions = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return categoryTransactions
    return categoryTransactions.filter(
      (tx) =>
        tx.title.toLowerCase().includes(q) ||
        tx.dateLabel.toLowerCase().includes(q)
    )
  }, [categoryTransactions, searchQuery])

  const totalPages = Math.max(
    1,
    Math.ceil(searchedTransactions.length / pageSize)
  )
  const safePage = Math.min(currentPage, totalPages)

  React.useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, pageSize, category, typeFilter, selectedPeriod])

  const paginatedTransactions = React.useMemo(() => {
    const start = (safePage - 1) * pageSize
    return searchedTransactions.slice(start, start + pageSize)
  }, [searchedTransactions, safePage, pageSize])

  const grouped = React.useMemo(() => {
    const map = new Map<
      string,
      { groupLabel: string; netTotal: number; items: TiczyTransaction[] }
    >()

    for (const tx of paginatedTransactions) {
      const signed = tx.type === "income" ? tx.amount : -tx.amount
      const existing = map.get(tx.dateIso)
      if (existing) {
        existing.netTotal += signed
        existing.items.push(tx)
      } else {
        map.set(tx.dateIso, {
          groupLabel: tx.groupLabel,
          netTotal: signed,
          items: [tx],
        })
      }
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([, group]) => group)
  }, [paginatedTransactions])

  const totalAmount = React.useMemo(() => {
    return searchedTransactions.reduce((sum, tx) => sum + tx.amount, 0)
  }, [searchedTransactions])

  const visual = getCategoryVisual(category)
  const categoryLabel = CATEGORY_LABELS[category] ?? category

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between rounded-2xl bg-primary px-3 py-2.5 text-primary-foreground shadow-sm">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={onBack}
          aria-label="Kembali ke kategori"
          className="size-8 rounded-full bg-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/25 hover:text-primary-foreground"
        >
          <IconArrowLeft className="size-4" />
        </Button>

        <div className="flex flex-col items-center text-center">
          <h2 className="text-sm font-bold leading-tight">{categoryLabel}</h2>
          <span className="text-[10px] font-semibold tracking-[0.14em] opacity-85 uppercase">
            {searchedTransactions.length} TRANSAKSI • {formatRupiah(totalAmount)}
          </span>
        </div>

        <div className="flex size-8 items-center justify-center rounded-full bg-primary-foreground/15 text-primary-foreground">
          {visual.icon}
        </div>
      </div>

      {/* Period Filter + Type Switcher */}
      <div className="flex flex-col gap-3">
        <PeriodFilter
          monthPeriods={monthPeriods}
          selectedPeriod={selectedPeriod}
          onSelectPeriod={onSelectPeriod}
        />

        <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted/60 p-1">
          <Button
            type="button"
            size="sm"
            variant={typeFilter === "semua" ? "default" : "ghost"}
            onClick={() => setTypeFilter("semua")}
            className="h-7 rounded-lg text-[11px] font-semibold"
          >
            Semua
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setTypeFilter("expense")}
            className={`h-7 rounded-lg text-[11px] font-semibold ${
              typeFilter === "expense"
                ? "bg-rose-200 text-rose-950 hover:bg-rose-200/90 hover:text-rose-950 dark:bg-rose-500/25 dark:text-rose-100 dark:hover:bg-rose-500/35 dark:hover:text-rose-100"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Pengeluaran
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setTypeFilter("income")}
            className={`h-7 rounded-lg text-[11px] font-semibold ${
              typeFilter === "income"
                ? "bg-emerald-200 text-emerald-950 hover:bg-emerald-200/90 hover:text-emerald-950 dark:bg-emerald-500/25 dark:text-emerald-100 dark:hover:bg-emerald-500/35 dark:hover:text-emerald-100"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Pemasukan
          </Button>
        </div>
      </div>

      {/* Sticky Search Bar */}
      <div className="sticky top-16 z-30 md:top-2">
        <div className="relative rounded-full bg-card shadow-xs">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Cari di ${categoryLabel}...`}
            aria-label={`Cari di ${categoryLabel}`}
            className="h-10 rounded-full border-border/80 bg-card pr-10 pl-10 text-sm shadow-none placeholder:text-muted-foreground/80 focus-visible:bg-card"
          />
          {searchQuery && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-1.5 size-7 -translate-y-1/2 rounded-full text-muted-foreground hover:text-foreground"
            >
              <IconX className="size-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Transaction List */}
      {grouped.length === 0 ? (
        <Card className="rounded-xl border border-dashed py-0">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Tidak ada transaksi ditemukan pada kategori ini.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3.5">
          {grouped.map((group, idx) => {
            const isGroupNegative = group.netTotal < 0
            const currYear = group.items[0].dateIso.slice(0, 4)
            const prevYear =
              idx > 0
                ? grouped[idx - 1].items[0].dateIso.slice(0, 4)
                : currYear
            const yearChanged = idx > 0 && currYear !== prevYear

            return (
              <React.Fragment key={group.groupLabel + group.items[0].dateIso}>
                {yearChanged && (
                  <div className="flex items-center gap-2 py-1">
                    <span className="h-px flex-1 bg-border" />
                    <span className="text-[11px] font-bold tracking-widest text-muted-foreground">
                      {currYear}
                    </span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                      {group.groupLabel}
                    </span>
                    <span
                      className={
                        isGroupNegative
                          ? "text-xs font-semibold tabular-nums text-rose-600 dark:text-rose-400"
                          : "text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400"
                      }
                    >
                      {formatRupiah(group.netTotal, true)}
                    </span>
                  </div>

                  <Card className="gap-0 overflow-hidden rounded-xl border border-border/70 bg-card py-0 shadow-none">
                    <CardContent className="divide-y divide-border/50 p-0">
                      {group.items.map((tx) => (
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
                </div>
              </React.Fragment>
            )
          })}

          {/* Pagination Bar */}
          {searchedTransactions.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-3 py-2 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <span className="tabular-nums">
                  {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, searchedTransactions.length)}{" "}
                  dari {searchedTransactions.length}
                </span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(val) => setPageSize(Number(val))}
                >
                  <SelectTrigger className="h-6 w-16 rounded-md border-border/70 px-2 text-[11px] font-medium">
                    <SelectValue>{pageSize}</SelectValue>
                  </SelectTrigger>
                  <SelectContent align="start">
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  aria-label="Halaman sebelumnya"
                  className="size-7 rounded-lg"
                >
                  <IconChevronLeft className="size-3.5" />
                </Button>
                <span className="min-w-12 text-center text-[11px] font-semibold tabular-nums">
                  {safePage} / {totalPages}
                </span>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  aria-label="Halaman berikutnya"
                  className="size-7 rounded-lg"
                >
                  <IconChevronRight className="size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
