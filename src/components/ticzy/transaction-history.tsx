import * as React from "react"
import {
  IconCar,
  IconCash,
  IconCheckbox,
  IconCoffee,
  IconDotsVertical,
  IconPencil,
  IconReceipt,
  IconScissors,
  IconShoppingBag,
  IconSparkles,
  IconToolsKitchen2,
  IconTrash,
  IconX,
} from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  formatRupiah,
  type CategoryKey,
  type TiczyTransaction,
} from "@/data/ticzy-data"

export type TypeFilter = "semua" | "income" | "expense"

function getCategoryVisual(category: CategoryKey) {
  switch (category) {
    case "gym":
      return {
        icon: <IconScissors className="size-4" />,
        bg: "bg-emerald-500 text-emerald-950",
      }
    case "coffee":
      return {
        icon: <IconCoffee className="size-4" />,
        bg: "bg-amber-800 text-amber-50",
      }
    case "food":
      return {
        icon: <IconToolsKitchen2 className="size-4" />,
        bg: "bg-orange-400 text-orange-950",
      }
    case "transport":
      return {
        icon: <IconCar className="size-4" />,
        bg: "bg-sky-400 text-sky-950",
      }
    case "shopping":
      return {
        icon: <IconShoppingBag className="size-4" />,
        bg: "bg-violet-400 text-violet-950",
      }
    case "bills":
      return {
        icon: <IconReceipt className="size-4" />,
        bg: "bg-rose-400 text-rose-950",
      }
    case "salary":
      return {
        icon: <IconCash className="size-4" />,
        bg: "bg-emerald-400 text-emerald-950",
      }
    default:
      return {
        icon: <IconSparkles className="size-4" />,
        bg: "bg-muted text-foreground",
      }
  }
}

interface TransactionHistoryProps {
  transactions: TiczyTransaction[]
  typeFilter: TypeFilter
  onTypeFilterChange: (value: TypeFilter) => void
  onEdit: (tx: TiczyTransaction) => void
  onDelete: (tx: TiczyTransaction) => void
  onDeleteMany: (ids: string[]) => void
}

export function TransactionHistory({
  transactions,
  typeFilter,
  onTypeFilterChange,
  onEdit,
  onDelete,
  onDeleteMany,
}: TransactionHistoryProps) {
  const [selectionMode, setSelectionMode] = React.useState(false)
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const [menuOpenId, setMenuOpenId] = React.useState<string | null>(null)
  const holdTimerRef = React.useRef<number | null>(null)

  const clearHoldTimer = React.useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }, [])

  React.useEffect(() => {
    return () => clearHoldTimer()
  }, [clearHoldTimer])

  React.useEffect(() => {
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev
      const visibleSet = new Set(transactions.map((t) => t.id))
      const next = new Set(Array.from(prev).filter((id) => visibleSet.has(id)))
      return next
    })
  }, [transactions])

  const grouped = React.useMemo(() => {
    const map = new Map<
      string,
      { groupLabel: string; netTotal: number; items: TiczyTransaction[] }
    >()

    for (const tx of transactions) {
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
  }, [transactions])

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
    transactions.length > 0 && selectedIds.size === transactions.length

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(transactions.map((t) => t.id)))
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
          <span className="h-3.5 w-1 rounded-full bg-foreground" />
          <h2 className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase">
            RIWAYAT TRANSAKSI
          </h2>
          <Badge
            variant="outline"
            className="h-5 rounded-full px-2 text-[11px] font-semibold tabular-nums"
          >
            {transactions.length}
          </Badge>
        </div>

        <div className="flex items-center gap-1.5">
          {transactions.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant={selectionMode ? "default" : "outline"}
              onClick={() =>
                selectionMode ? exitSelection() : setSelectionMode(true)
              }
              className="h-7 rounded-full px-2.5 text-[11px] font-semibold"
            >
              <IconCheckbox className="size-3.5" />
              <span>{selectionMode ? "Selesai" : "Pilih"}</span>
            </Button>
          )}

          <Select
            value={typeFilter}
            onValueChange={(val) => onTypeFilterChange(val as TypeFilter)}
          >
            <SelectTrigger className="h-7 w-28 rounded-full px-3 text-[11px] font-semibold tracking-wider uppercase sm:w-32">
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

      {/* Bulk Action Bar when in selection mode (sticky on scroll) */}
      {selectionMode && (
        <div className="sticky top-2 z-30 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background/95 px-3 py-1.5 shadow-sm backdrop-blur-md">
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
                <div className="flex items-center justify-between px-0.5">
                  <Badge className="h-5 rounded-full bg-foreground px-2.5 text-[10px] font-bold tracking-wider text-background uppercase hover:bg-foreground">
                    {group.groupLabel}
                  </Badge>

                  <Badge
                    variant="outline"
                    className={
                      isGroupNegative
                        ? "h-5 rounded-full border-foreground/20 bg-rose-200/80 px-2.5 text-[11px] font-bold tabular-nums text-rose-950"
                        : "h-5 rounded-full border-foreground/20 bg-emerald-200/80 px-2.5 text-[11px] font-bold tabular-nums text-emerald-950"
                    }
                  >
                    {formatRupiah(group.netTotal, true)}
                  </Badge>
                </div>

                {/* Group Items inside one compact Card */}
                <Card className="gap-0 overflow-hidden rounded-xl border border-border/90 bg-card py-0 shadow-xs">
                  <CardContent className="divide-y divide-border/70 p-0">
                    {group.items.map((tx) => {
                      const visual = getCategoryVisual(tx.category)
                      const signedValue =
                        tx.type === "income" ? tx.amount : -tx.amount
                      const isSelected = selectedIds.has(tx.id)

                      return (
                        <div
                          key={tx.id}
                          onClick={() => {
                            if (selectionMode) toggleSelect(tx.id)
                          }}
                          onContextMenu={(e) => {
                            if (selectionMode) return
                            e.preventDefault()
                            clearHoldTimer()
                            setMenuOpenId(tx.id)
                          }}
                          onPointerDown={(e) => {
                            if (selectionMode || e.button !== 0) return
                            clearHoldTimer()
                            holdTimerRef.current = window.setTimeout(() => {
                              setMenuOpenId(tx.id)
                              holdTimerRef.current = null
                            }, 450)
                          }}
                          onPointerUp={clearHoldTimer}
                          onPointerCancel={clearHoldTimer}
                          onPointerLeave={clearHoldTimer}
                          className={`flex select-none items-center justify-between gap-2.5 px-3 py-1.5 transition-colors ${
                            selectionMode ? "cursor-pointer" : ""
                          } ${
                            isSelected
                              ? "bg-primary/10 hover:bg-primary/15"
                              : "hover:bg-accent/30"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {selectionMode && (
                              <Checkbox
                                checked={isSelected}
                                onCheckedChange={() => toggleSelect(tx.id)}
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`Pilih ${tx.title}`}
                              />
                            )}

                            <div
                              className={`flex size-7 shrink-0 items-center justify-center rounded-full border border-foreground/20 ${visual.bg}`}
                            >
                              {visual.icon}
                            </div>

                            <div className="flex min-w-0 flex-col">
                              <span className="truncate text-[13px] font-semibold leading-tight text-foreground">
                                {tx.title}
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] text-muted-foreground">
                                  {tx.dateLabel}
                                </span>
                                {tx.synced && (
                                  <Badge
                                    variant="outline"
                                    className="h-3.5 rounded-full border-emerald-600/40 bg-emerald-500/15 px-1.5 text-[8px] font-bold tracking-wider text-emerald-700 uppercase dark:text-emerald-300"
                                  >
                                    TERSINKRON
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1">
                            <span
                              className={`text-[13px] font-bold tabular-nums ${
                                tx.type === "income"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-foreground"
                              }`}
                            >
                              {formatRupiah(signedValue, tx.type === "income")}
                            </span>

                            {!selectionMode && (
                              <DropdownMenu
                                open={menuOpenId === tx.id}
                                onOpenChange={(open) =>
                                  setMenuOpenId(open ? tx.id : null)
                                }
                              >
                                <DropdownMenuTrigger
                                  render={
                                    <Button
                                      type="button"
                                      size="icon"
                                      variant="ghost"
                                      aria-label={`Opsi untuk ${tx.title}`}
                                      onPointerDown={(e) => e.stopPropagation()}
                                      className="size-7 rounded-full text-muted-foreground hover:text-foreground"
                                    />
                                  }
                                >
                                  <IconDotsVertical className="size-3.5" />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setMenuOpenId(null)
                                      onEdit(tx)
                                    }}
                                  >
                                    <IconPencil className="size-4" />
                                    <span>Edit</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => {
                                      setMenuOpenId(null)
                                      startSelectionWith(tx.id)
                                    }}
                                  >
                                    <IconCheckbox className="size-4" />
                                    <span>Pilih</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => {
                                      setMenuOpenId(null)
                                      onDelete(tx)
                                    }}
                                  >
                                    <IconTrash className="size-4" />
                                    <span>Hapus</span>
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
                        </div>
                      )
                    })}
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
