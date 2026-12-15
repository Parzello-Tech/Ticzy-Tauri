import * as React from "react"
import { IconCheckbox, IconPlus, IconSearch, IconTrash, IconX } from "@tabler/icons-react"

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
  onAddTransaction?: () => void
  onSelectTitle?: (title: string) => void
  onEdit: (tx: TiczyTransaction) => void
  onDelete: (tx: TiczyTransaction) => void
  onDeleteMany: (ids: string[]) => void
}

export function TransactionHistory({
  transactions,
  typeFilter,
  onTypeFilterChange,
  onAddTransaction,
  onSelectTitle,
  onEdit,
  onDelete,
  onDeleteMany,
}: TransactionHistoryProps) {
  const [selectionMode, setSelectionMode] = React.useState(false)
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = React.useState("")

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

    for (const tx of searchedTransactions) {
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
  }, [searchedTransactions])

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
              className="h-7 rounded-lg px-2.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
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
      <div className="sticky top-2 z-30 flex flex-col gap-2">
        <div className="relative rounded-lg bg-background/95 shadow-xs backdrop-blur-md">
          <IconSearch className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari transaksi..."
            aria-label="Cari transaksi"
            className="h-8 rounded-lg border-border/70 bg-muted/40 pr-8 pl-8 text-xs shadow-none placeholder:text-muted-foreground/80 focus-visible:bg-background"
          />
          {searchQuery && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => setSearchQuery("")}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-1 size-6 -translate-y-1/2 rounded-full text-muted-foreground hover:text-foreground"
            >
              <IconX className="size-3.5" />
            </Button>
          )}
        </div>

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
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/95 px-3 py-1.5 shadow-sm backdrop-blur-md">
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
        <Card className="rounded-xl border border-dashed py-0">
          <CardContent className="flex flex-col items-center justify-center gap-1 py-8 text-center">
            <p className="text-sm font-medium text-foreground">
              Belum ada transaksi pada periode ini
            </p>
            <p className="text-xs text-muted-foreground">
              Tekan tombol Catat untuk mulai mencatat transaksi baru.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3.5">
          {grouped.map((group) => {
            const isGroupNegative = group.netTotal < 0
            return (
              <div
                key={group.groupLabel + group.items[0].dateIso}
                className="flex flex-col gap-2"
              >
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
            )
          })}
        </div>
      )}
    </section>
  )
}
