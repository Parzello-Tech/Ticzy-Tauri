import * as React from "react"
import {
  IconArrowLeft,
  IconRestore,
  IconSearch,
  IconTrash,
  IconTrashOff,
} from "@tabler/icons-react"

import { BookIcon } from "@/components/ticzy/book-icon"
import { ResponsiveDialog } from "@/components/ticzy/responsive-dialog"
import { getCategoryVisual } from "@/components/ticzy/transaction-item-row"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  formatRupiah,
  type AccountBook,
  type TiczyTransaction,
} from "@/data/ticzy-data"

interface TrashViewProps {
  items: TiczyTransaction[]
  deletedBooks?: AccountBook[]
  books: AccountBook[]
  loading?: boolean
  onRestore: (ids: string[]) => void
  onPermanentDelete: (ids: string[]) => void
  onRestoreBooks?: (ids: string[]) => void
  onPermanentDeleteBooks?: (ids: string[]) => void
  onBack: () => void
}

type ConfirmDeleteTarget =
  | { kind: "tx"; ids: string[] }
  | { kind: "book"; ids: string[] }
  | { kind: "all"; txIds: string[]; bookIds: string[] }

export function TrashView({
  items,
  deletedBooks = [],
  books,
  loading = false,
  onRestore,
  onPermanentDelete,
  onRestoreBooks,
  onPermanentDeleteBooks,
  onBack,
}: TrashViewProps) {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const [confirmTarget, setConfirmTarget] =
    React.useState<ConfirmDeleteTarget | null>(null)
  const totalTrashCount = items.length + deletedBooks.length

  const bookNameMap = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const b of books) map.set(b.id, b.label)
    return map
  }, [books])

  const filteredItems = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (tx) =>
        tx.title.toLowerCase().includes(q) ||
        tx.dateLabel.toLowerCase().includes(q) ||
        (bookNameMap.get(tx.accountId) ?? "").toLowerCase().includes(q)
    )
  }, [items, searchQuery, bookNameMap])

  React.useEffect(() => {
    const valid = new Set(items.map((i) => i.id))
    setSelectedIds((prev) => {
      const next = new Set(Array.from(prev).filter((id) => valid.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [items])

  const allSelected =
    filteredItems.length > 0 &&
    filteredItems.every((tx) => selectedIds.has(tx.id))

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredItems.map((tx) => tx.id)))
    }
  }

  const handleConfirmDelete = () => {
    if (!confirmTarget) return
    if (confirmTarget.kind === "tx") {
      onPermanentDelete(confirmTarget.ids)
      setSelectedIds(new Set())
    } else if (confirmTarget.kind === "book") {
      onPermanentDeleteBooks?.(confirmTarget.ids)
    } else {
      if (confirmTarget.txIds.length > 0) {
        onPermanentDelete(confirmTarget.txIds)
      }
      if (confirmTarget.bookIds.length > 0) {
        onPermanentDeleteBooks?.(confirmTarget.bookIds)
      }
      setSelectedIds(new Set())
    }
    setConfirmTarget(null)
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between rounded-2xl bg-primary px-3 py-2.5 text-primary-foreground shadow-sm">
        <Button
          type="button"
          size="icon"
          variant="secondary"
          onClick={onBack}
          aria-label="Kembali"
          className="size-8 rounded-full bg-white text-primary shadow-xs hover:bg-white/90 hover:text-primary"
        >
          <IconArrowLeft className="size-4" />
        </Button>

        <div className="flex items-center gap-2">
          <h2 className="text-xs font-bold tracking-[0.18em] uppercase">
            SAMPAH
          </h2>
          {totalTrashCount > 0 && (
            <Badge
              variant="secondary"
              className="h-5 rounded-full bg-white/20 px-2 text-[10px] font-bold text-white"
            >
              {totalTrashCount}
            </Badge>
          )}
        </div>

        {totalTrashCount > 0 ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() =>
              setConfirmTarget({
                kind: "all",
                txIds: items.map((i) => i.id),
                bookIds: deletedBooks.map((b) => b.id),
              })
            }
            className="h-8 rounded-full bg-white/15 px-3 text-[11px] font-semibold text-white hover:bg-white/25"
          >
            Kosongkan
          </Button>
        ) : (
          <div className="size-8" />
        )}
      </div>

      {/* Search & Bulk Actions */}
      {items.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <div className="relative rounded-full bg-card shadow-xs">
            <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari di sampah..."
              className="h-10 rounded-full border-border/80 bg-transparent pl-9 text-sm shadow-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card px-3.5 py-2">
            <button
              type="button"
              onClick={toggleSelectAll}
              className="flex items-center gap-2 text-xs font-semibold text-foreground"
            >
              <Checkbox checked={allSelected} />
              <span>
                {allSelected ? "Batal Semua" : "Pilih Semua"} (
                {selectedIds.size})
              </span>
            </button>

            {selectedIds.size > 0 && (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onRestore(Array.from(selectedIds))
                    setSelectedIds(new Set())
                  }}
                  className="h-7 rounded-full px-2.5 text-[11px] font-semibold"
                >
                  <IconRestore className="size-3.5" />
                  <span>Pulihkan</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={() =>
                    setConfirmTarget({
                      kind: "tx",
                      ids: Array.from(selectedIds),
                    })
                  }
                  className="h-7 rounded-full px-2.5 text-[11px] font-semibold"
                >
                  <IconTrash className="size-3.5" />
                  <span>Hapus ({selectedIds.size})</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Deleted Books Section */}
      {!loading && deletedBooks.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="px-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
            Buku Dihapus ({deletedBooks.length})
          </span>
          <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
            <CardContent className="flex flex-col divide-y divide-border/60 p-0">
              {deletedBooks.map((book) => (
                <div
                  key={book.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: book.color ?? "#1E88E5" }}
                    >
                      <BookIcon icon={book.icon} className="size-4" />
                    </span>
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium text-foreground">
                        {book.label}
                      </span>
                      {book.description && (
                        <span className="truncate text-[11px] text-muted-foreground">
                          {book.description}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      onClick={() => onRestoreBooks?.([book.id])}
                      aria-label={`Pulihkan buku ${book.label}`}
                      title="Pulihkan buku"
                      className="size-7 rounded-full text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                    >
                      <IconRestore className="size-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      onClick={() =>
                        setConfirmTarget({ kind: "book", ids: [book.id] })
                      }
                      aria-label={`Hapus permanen buku ${book.label}`}
                      title="Hapus permanen buku"
                      className="size-7 rounded-full text-destructive hover:text-destructive"
                    >
                      <IconTrash className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* List */}
      {loading ? (
        <Card className="rounded-2xl border border-border/80 py-0 shadow-none">
          <CardContent className="py-10 text-center text-xs text-muted-foreground">
            Memuat data sampah...
          </CardContent>
        </Card>
      ) : totalTrashCount === 0 || (items.length > 0 && filteredItems.length === 0) ? (
        <Card className="rounded-2xl border border-dashed py-0 shadow-none">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-12 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <IconTrashOff className="size-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              {totalTrashCount === 0 ? "Sampah kosong" : "Tidak ditemukan"}
            </p>
            <p className="text-xs text-muted-foreground">
              {totalTrashCount === 0
                ? "Buku atau transaksi yang dihapus akan muncul di sini."
                : "Coba kata kunci lain."}
            </p>
          </CardContent>
        </Card>
      ) : filteredItems.length === 0 ? null : (
        <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="flex flex-col divide-y divide-border/60 p-0">
            {filteredItems.map((tx) => {
              const visual = getCategoryVisual(tx.category)
              const checked = selectedIds.has(tx.id)
              return (
                <div
                  key={tx.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 transition-colors ${
                    checked ? "bg-primary/8" : "hover:bg-muted/40"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleSelect(tx.id)}
                      aria-label={`Pilih ${tx.title}`}
                    />
                    <div
                      className={`flex size-8 shrink-0 items-center justify-center rounded-full ${visual.bg}`}
                    >
                      {visual.icon}
                    </div>
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium text-foreground">
                        {tx.title}
                      </span>
                      <span className="truncate text-[11px] text-muted-foreground">
                        {tx.dateLabel} •{" "}
                        {bookNameMap.get(tx.accountId) ?? "Pribadi"}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`mr-1 text-xs font-semibold tabular-nums sm:text-sm ${
                        tx.type === "income"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-foreground"
                      }`}
                    >
                      {tx.type === "income" ? "+" : "-"}
                      {formatRupiah(tx.amount)}
                    </span>

                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      onClick={() => onRestore([tx.id])}
                      aria-label={`Pulihkan ${tx.title}`}
                      title="Pulihkan"
                      className="size-7 rounded-full text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                    >
                      <IconRestore className="size-3.5" />
                    </Button>

                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      onClick={() =>
                        setConfirmTarget({ kind: "tx", ids: [tx.id] })
                      }
                      aria-label={`Hapus permanen ${tx.title}`}
                      title="Hapus permanen"
                      className="size-7 rounded-full text-destructive hover:text-destructive"
                    >
                      <IconTrash className="size-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}

      {/* Confirm Permanent Delete Dialog */}
      <ResponsiveDialog
        open={Boolean(confirmTarget)}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null)
        }}
        headerCentered
        title="Hapus Permanen?"
        description={
          confirmTarget?.kind === "all"
            ? "Seluruh buku dan transaksi di sampah akan dihapus permanen dan tidak dapat dipulihkan."
            : confirmTarget?.kind === "book"
              ? "Buku ini akan dihapus permanen dan tidak dapat dipulihkan."
              : confirmTarget && confirmTarget.ids.length > 1
                ? `${confirmTarget.ids.length} transaksi akan dihapus permanen dan tidak dapat dipulihkan.`
                : "Transaksi ini akan dihapus permanen dan tidak dapat dipulihkan."
        }
      >
        <div className="grid grid-cols-2 gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setConfirmTarget(null)}
            className="h-10 rounded-full font-semibold"
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirmDelete}
            className="h-10 rounded-full font-semibold"
          >
            Hapus Permanen
          </Button>
        </div>
      </ResponsiveDialog>
    </div>
  )
}
