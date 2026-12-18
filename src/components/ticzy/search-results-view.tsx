import * as React from "react"
import {
  IconArrowLeft,
  IconArrowsSort,
  IconChevronLeft,
  IconChevronRight,
  IconSearch,
  IconTrendingDown,
  IconTrendingUp,
  IconX,
} from "@tabler/icons-react"

import { TransactionItemRow } from "@/components/ticzy/transaction-item-row"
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
  type TiczyTransaction,
} from "@/data/ticzy-data"

type SortOption = "date-desc" | "date-asc" | "name-asc" | "name-desc"

const SORT_LABELS: Record<SortOption, string> = {
  "date-desc": "Tanggal (Terbaru)",
  "date-asc": "Tanggal (Terlama)",
  "name-asc": "Nama (A–Z)",
  "name-desc": "Nama (Z–A)",
}

const PAGE_SIZE = 50

interface SearchResultsViewProps {
  initialQuery: string
  transactions: TiczyTransaction[]
  onBack: () => void
  onSelectTitle?: (title: string) => void
  onEdit?: (tx: TiczyTransaction) => void
  onDelete?: (tx: TiczyTransaction) => void
}

export function SearchResultsView({
  initialQuery,
  transactions,
  onBack,
  onSelectTitle,
  onEdit,
  onDelete,
}: SearchResultsViewProps) {
  const [inputQuery, setInputQuery] = React.useState(initialQuery)
  const [activeQuery, setActiveQuery] = React.useState(initialQuery)
  const [sortBy, setSortBy] = React.useState<SortOption>("date-desc")
  const [categoryFilter, setCategoryFilter] = React.useState<
    "semua" | CategoryKey
  >("semua")
  const [currentPage, setCurrentPage] = React.useState(1)

  React.useEffect(() => {
    setInputQuery(initialQuery)
    setActiveQuery(initialQuery)
    setCategoryFilter("semua")
    setCurrentPage(1)
  }, [initialQuery])

  const matchedTransactions = React.useMemo(() => {
    const q = activeQuery.trim().toLowerCase()
    if (!q) return transactions
    return transactions.filter((tx) => {
      const categoryLabel = (CATEGORY_LABELS[tx.category] ?? "").toLowerCase()
      return (
        tx.title.toLowerCase().includes(q) ||
        tx.dateLabel.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        categoryLabel.includes(q)
      )
    })
  }, [transactions, activeQuery])

  const availableCategories = React.useMemo(() => {
    const counts = new Map<CategoryKey, number>()
    for (const tx of matchedTransactions) {
      counts.set(tx.category, (counts.get(tx.category) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([id, count]) => ({
        id,
        label: CATEGORY_LABELS[id] ?? id,
        count,
      }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  }, [matchedTransactions])

  React.useEffect(() => {
    if (
      categoryFilter !== "semua" &&
      !availableCategories.some((c) => c.id === categoryFilter)
    ) {
      setCategoryFilter("semua")
    }
  }, [availableCategories, categoryFilter])

  const filteredTransactions = React.useMemo(() => {
    if (categoryFilter === "semua") return matchedTransactions
    return matchedTransactions.filter((tx) => tx.category === categoryFilter)
  }, [matchedTransactions, categoryFilter])

  const sortedTransactions = React.useMemo(() => {
    const items = [...filteredTransactions]
    items.sort((a, b) => {
      switch (sortBy) {
        case "date-asc":
          return a.dateIso.localeCompare(b.dateIso)
        case "name-asc": {
          const cmp = a.title.localeCompare(b.title, "id-ID", {
            sensitivity: "base",
          })
          return cmp !== 0 ? cmp : b.dateIso.localeCompare(a.dateIso)
        }
        case "name-desc": {
          const cmp = b.title.localeCompare(a.title, "id-ID", {
            sensitivity: "base",
          })
          return cmp !== 0 ? cmp : b.dateIso.localeCompare(a.dateIso)
        }
        case "date-desc":
        default:
          return b.dateIso.localeCompare(a.dateIso)
      }
    })
    return items
  }, [filteredTransactions, sortBy])

  const { totalIncome, totalExpense } = React.useMemo(() => {
    return sortedTransactions.reduce(
      (acc, tx) => {
        if (tx.type === "income") acc.totalIncome += tx.amount
        else acc.totalExpense += tx.amount
        return acc
      },
      { totalIncome: 0, totalExpense: 0 }
    )
  }, [sortedTransactions])

  const totalPages = Math.max(
    1,
    Math.ceil(sortedTransactions.length / PAGE_SIZE)
  )

  React.useEffect(() => {
    setCurrentPage(1)
  }, [activeQuery, categoryFilter, sortBy])

  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const paginatedTransactions = React.useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return sortedTransactions.slice(start, start + PAGE_SIZE)
  }, [sortedTransactions, currentPage])

  const startItem =
    sortedTransactions.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1
  const endItem = Math.min(currentPage * PAGE_SIZE, sortedTransactions.length)

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setActiveQuery(inputQuery.trim())
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between rounded-2xl bg-primary px-3 py-2.5 text-primary-foreground shadow-sm">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={onBack}
          aria-label="Kembali"
          className="size-8 rounded-full bg-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/25 hover:text-primary-foreground"
        >
          <IconArrowLeft className="size-4" />
        </Button>

        <div className="flex flex-col items-center text-center">
          <h2 className="text-sm font-bold leading-tight">Hasil Pencarian</h2>
          <span className="text-[10px] font-semibold tracking-[0.14em] opacity-85 uppercase">
            {sortedTransactions.length.toLocaleString("id-ID")} ITEM DITEMUKAN
          </span>
        </div>

        <div className="flex size-8 items-center justify-center rounded-full bg-primary-foreground/15 text-primary-foreground">
          <IconSearch className="size-4" />
        </div>
      </div>

      {/* Search Form */}
      <form onSubmit={handleSearchSubmit} className="sticky top-2 z-30">
        <div className="relative flex items-center rounded-full bg-card shadow-xs">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="Cari transaksi..."
            aria-label="Cari transaksi"
            className="h-10 rounded-full border-border/80 bg-card pr-20 pl-10 text-sm shadow-none placeholder:text-muted-foreground/80 focus-visible:bg-card"
          />
          <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-1">
            {inputQuery && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => {
                  setInputQuery("")
                  setActiveQuery("")
                }}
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
              aria-label="Cari"
              className="size-7 rounded-full"
            >
              <IconSearch className="size-3.5" />
            </Button>
          </div>
        </div>
      </form>

      {/* Info & Sort Bar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <p className="px-1 text-xs text-muted-foreground">
          Ditemukan{" "}
          <span className="font-bold text-foreground tabular-nums">
            {sortedTransactions.length.toLocaleString("id-ID")}
          </span>{" "}
          transaksi
          {activeQuery.trim() && (
            <>
              {" "}
              untuk{" "}
              <span className="font-semibold text-foreground">
                &ldquo;{activeQuery.trim()}&rdquo;
              </span>
            </>
          )}
        </p>

        <div
          className={`grid w-full gap-2 sm:flex sm:w-auto sm:items-center ${
            availableCategories.length > 0 ? "grid-cols-2" : "grid-cols-1"
          }`}
        >
          {availableCategories.length > 0 && (
            <Select
              value={categoryFilter}
              onValueChange={(val) =>
                setCategoryFilter(val as "semua" | CategoryKey)
              }
            >
              <SelectTrigger className="h-8 w-full min-w-0 rounded-lg border-border/70 bg-card px-2.5 text-xs font-medium sm:w-40">
                <SelectValue>
                  <span className="truncate">
                    {categoryFilter === "semua"
                      ? "Semua Kategori"
                      : (CATEGORY_LABELS[categoryFilter] ?? categoryFilter)}
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="start">
                <SelectItem value="semua">
                  Semua Kategori ({matchedTransactions.length})
                </SelectItem>
                {availableCategories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.label} ({cat.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select
            value={sortBy}
            onValueChange={(val) => setSortBy(val as SortOption)}
          >
            <SelectTrigger className="h-8 w-full min-w-0 rounded-lg border-border/70 bg-card px-2.5 text-xs font-medium sm:w-40">
              <div className="flex min-w-0 items-center gap-1.5">
                <IconArrowsSort className="size-3.5 shrink-0 text-muted-foreground" />
                <SelectValue>
                  <span className="truncate">{SORT_LABELS[sortBy]}</span>
                </SelectValue>
              </div>
            </SelectTrigger>
            <SelectContent align="end">
              <SelectItem value="date-desc">Tanggal (Terbaru)</SelectItem>
              <SelectItem value="date-asc">Tanggal (Terlama)</SelectItem>
              <SelectItem value="name-asc">Nama (A–Z)</SelectItem>
              <SelectItem value="name-desc">Nama (Z–A)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Results List */}
      {paginatedTransactions.length === 0 ? (
        <Card className="rounded-xl border border-dashed py-0">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Tidak ada transaksi yang cocok dengan pencarian Anda.
          </CardContent>
        </Card>
      ) : (
        <Card className="gap-0 overflow-hidden rounded-xl border border-border/70 bg-card py-0 shadow-none">
          <div className="grid grid-cols-2 divide-x divide-border/60 border-b border-border/60 bg-muted/25">
            <div
              className="flex min-w-0 items-center justify-center gap-1.5 px-3 py-2 text-emerald-600 dark:text-emerald-400"
              title="Total Pemasukan"
            >
              <IconTrendingUp className="size-4 shrink-0" />
              <span className="truncate text-xs font-bold tabular-nums sm:text-sm">
                {formatRupiah(totalIncome)}
              </span>
            </div>
            <div
              className="flex min-w-0 items-center justify-center gap-1.5 px-3 py-2 text-rose-600 dark:text-rose-400"
              title="Total Pengeluaran"
            >
              <IconTrendingDown className="size-4 shrink-0" />
              <span className="truncate text-xs font-bold tabular-nums sm:text-sm">
                {formatRupiah(totalExpense)}
              </span>
            </div>
          </div>
          <CardContent className="divide-y divide-border/50 p-0">
            {paginatedTransactions.map((tx) => (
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

      {/* Pagination (50 per page) */}
      {sortedTransactions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card px-3 py-2 text-xs">
          <span className="text-muted-foreground tabular-nums">
            Menampilkan {startItem}–{endItem} dari{" "}
            {sortedTransactions.length.toLocaleString("id-ID")} (50/halaman)
          </span>

          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="outline"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Halaman sebelumnya"
                className="size-7 rounded-lg"
              >
                <IconChevronLeft className="size-3.5" />
              </Button>
              <span className="px-2 font-semibold tabular-nums">
                {currentPage} / {totalPages}
              </span>
              <Button
                type="button"
                size="icon"
                variant="outline"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                aria-label="Halaman berikutnya"
                className="size-7 rounded-lg"
              >
                <IconChevronRight className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
