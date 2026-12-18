import * as React from "react"
import {
  IconCheckbox,
  IconChevronLeft,
  IconChevronRight,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from "@tabler/icons-react"

import { TransactionItemRow } from "@/components/ticzy/transaction-item-row"
import { Badge } from "@/components/ui/badge"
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
import { formatRupiah, type TiczyTransaction } from "@/data/ticzy-data"

export type TypeFilter = "semua" | "income" | "expense"

interface TransactionHistoryProps {
  transactions: TiczyTransaction[]
  typeFilter: TypeFilter
  onTypeFilterChange: (value: TypeFilter) => void
  enablePagination?: boolean
  onAddTransaction?: () => void
  onSearchSubmit?: (query: string) => void
  onSelectTitle?: (title: string) => void
  onEdit: (tx: TiczyTransaction) => void
  onDelete: (tx: TiczyTransaction) => void
  onDeleteMany: (ids: string[]) => void
}

export function TransactionHistory({
  transactions,
  typeFilter,
  onTypeFilterChange,
  enablePagination = false,
  onAddTransaction,
  onSearchSubmit,
  onSelectTitle,
  onEdit,
  onDelete,
  onDeleteMany,
}: TransactionHistoryProps) {
  const [selectionMode, setSelectionMode] = React.useState(false)
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = React.useState("")
  const [currentPage, setCurrentPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(20)

  const searchedTransactions = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return transactions
    return transactions.filter(
      (tx) =>
        tx.title.toLowerCase().includes(q) ||
        tx.dateLabel.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q)
    )
  }, [transactions, searchQuery])

  const totalPages = Math.max(
    1,
    Math.ceil(searchedTransactions.length / pageSize)
  )

  React.useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, typeFilter, pageSize, transactions.length])

  const safePage = Math.min(currentPage, totalPages)

  const paginatedTransactions = React.useMemo(() => {
    if (!enablePagination) return searchedTransactions
    const start = (safePage - 1) * pageSize
    return searchedTransactions.slice(start, start + pageSize)
  }, [searchedTransactions, safePage, pageSize, enablePagination])

  React.useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev
      const visibleSet = new Set(searchedTransactions.map((t) => t.id))
      return new Set(Array.from(prev).filter((id) => visibleSet.has(id)))
    })
  }, [searchedTransactions])

  const grouped = React.useMemo(() => {
    const map = new Map<
      string,
      { groupLabel: string; netTotal: number; items: TiczyTransaction[] }
    >()

    for (const tx of paginatedTransactions) {
      const existing = map.get(tx.dateIso)
      const signedAmount = tx.type === "income" ? tx.amount : -tx.amount
      if (existing) {
        existing.netTotal += signedAmount
        existing.items.push(tx)
      } else {
        map.set(tx.dateIso, {
          groupLabel: tx.groupLabel,
          netTotal: signedAmount,
          items: [tx],
        })
      }
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([, group]) => group)
  }, [paginatedTransactions])

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const startSelectionWith = (id: string) => {
    setSelectionMode(true)
    setSelectedIds(new Set([id]))
  }

  const exitSelection = () => {
    setSelectionMode(false)
    setSelectedIds(new Set())
  }

  const allSelected =
    searchedTransactions.length > 0 &&
    selectedIds.size === searchedTransactions.length

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(searchedTransactions.map((t) => t.id)))
    }
  }

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return
    onDeleteMany(Array.from(selectedIds))
    exitSelection()
  }

  const filterLabel =
    typeFilter === "semua"
      ? "SEMUA"
      : typeFilter === "income"
        ? "PEMASUKAN"
        : "PENGELUARAN"

  return (
    <section className="flex flex-col gap-3">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[11px] font-semibold tracking-[0.12em] text-muted-foreground uppercase">
            RIWAYAT TRANSAKSI
          </h2>
          <Badge
            variant="secondary"
            className="h-5 rounded-full px-2 text-[11px] font-semibold tabular-nums"
          >
            {searchedTransactions.length}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          {transactions.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant={selectionMode ? "default" : "ghost"}
              onClick={() =>
                selectionMode ? exitSelection() : setSelectionMode(true)
              }
              className={`h-7 rounded-lg px-2.5 text-[11px] font-semibold ${
                selectionMode
                  ? "text-primary-foreground hover:text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <IconCheckbox className="size-3.5" />
              <span>{selectionMode ? "Selesai" : "Pilih"}</span>
            </Button>
          )}

          <Select
            value={typeFilter}
            onValueChange={(val) => onTypeFilterChange(val as TypeFilter)}
          >
            <SelectTrigger className="h-7 w-28 rounded-lg border-border/70 px-2.5 text-[11px] font-semibold tracking-wider uppercase sm:w-32">
              <SelectValue placeholder={filterLabel}>{filterLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="semua">SEMUA</SelectItem>
              <SelectItem value="income">PEMASUKAN</SelectItem>
              <SelectItem value="expense">PENGELUARAN</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Sticky Search Bar & Bulk Action Bar */}
      <div className="sticky top-16 z-30 flex flex-col gap-2 md:top-2">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const q = searchQuery.trim()
            if (q) {
              onSearchSubmit?.(q)
            }
          }}
          className="relative rounded-full bg-card shadow-xs"
        >
          <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari transaksi..."
            aria-label="Cari transaksi"
            className="h-10 rounded-full border-border/80 bg-card pr-20 pl-10 text-sm shadow-none placeholder:text-muted-foreground/80 focus-visible:bg-card"
          />
          <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-1">
            {searchQuery && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                className="size-7 rounded-full text-muted-foreground hover:text-foreground"
              >
                <IconX className="size-4" />
              </Button>
            )}
            <Button
              type="submit"
              size="icon"
              variant="default"
              aria-label="Cari transaksi"
              className="size-7 rounded-full"
            >
              <IconSearch className="size-3.5" />
            </Button>
          </div>
        </form>

        {onAddTransaction && !selectionMode && (
          <Button
            type="button"
            size="sm"
            onClick={onAddTransaction}
            className="hidden h-8 w-full rounded-lg bg-primary text-xs font-semibold text-primary-foreground shadow-xs hover:bg-primary/90 md:inline-flex"
          >
            <IconPlus className="size-3.5" />
            <span>Catat Transaksi Baru</span>
          </Button>
        )}

        {/* Bulk Action Bar when in selection mode */}
        {selectionMode && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-card px-3 py-1.5 shadow-sm">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold tabular-nums">
              {selectedIds.size} dipilih
            </span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={toggleSelectAll}
              className="h-6 rounded-full px-2 text-[11px] font-semibold"
            >
              {allSelected ? "Batal Semua" : "Pilih Semua"}
            </Button>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={selectedIds.size === 0}
              onClick={handleDeleteSelected}
              className="h-7 rounded-full px-3 text-[11px] font-semibold"
            >
              <IconTrash className="size-3.5" />
              <span>Hapus ({selectedIds.size})</span>
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={exitSelection}
              aria-label="Tutup mode pilih"
              className="size-7 rounded-full"
            >
              <IconX className="size-3.5" />
            </Button>
          </div>
        </div>
        )}
      </div>

      {/* Grouped List */}
      {grouped.length === 0 ? (
        <button
          type="button"
          onClick={onAddTransaction}
          className="group flex w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-border/80 bg-muted/20 px-4 py-9 text-center transition-colors hover:border-primary/60 hover:bg-primary/5"
        >
          <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform group-hover:scale-105">
            <IconPlus className="size-5" />
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-foreground">
              Belum ada transaksi
            </span>
            <span className="text-xs text-muted-foreground">
              Ketuk di sini untuk tambah transaksi baru
            </span>
          </div>
        </button>
      ) : (
        <div className="flex flex-col gap-3.5">
          {grouped.map((group, idx) => {
            const isGroupNegative = group.netTotal < 0
            const currYear = group.items[0].dateIso.slice(0, 4)
            const prevYear =
              idx > 0 ? grouped[idx - 1].items[0].dateIso.slice(0, 4) : currYear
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
                {/* Date Group Header */}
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

                {/* Group Items inside one compact Card */}
                <Card className="gap-0 overflow-hidden rounded-xl border border-border/70 bg-card py-0 shadow-none">
                  <CardContent className="divide-y divide-border/50 p-0">
                    {group.items.map((tx) => (
                      <TransactionItemRow
                        key={tx.id}
                        transaction={tx}
                        selectionMode={selectionMode}
                        isSelected={selectedIds.has(tx.id)}
                        onToggleSelect={toggleSelect}
                        onStartSelection={startSelectionWith}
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

          {/* Pagination Bar (only when displaying all data) */}
          {enablePagination && searchedTransactions.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-3 py-2 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <span className="tabular-nums">
                  {(safePage - 1) * pageSize + 1}–
                  {Math.min(safePage * pageSize, searchedTransactions.length)} dari{" "}
                  {searchedTransactions.length}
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
    </section>
  )
}
