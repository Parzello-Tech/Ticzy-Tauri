import * as React from "react"
import {
  IconArrowsLeftRight,
  IconBarbell,
  IconBolt,
  IconCalendarEvent,
  IconCar,
  IconCash,
  IconCheckbox,
  IconCloudCheck,
  IconCloudOff,
  IconCoffee,
  IconDeviceDesktop,
  IconDots,
  IconDotsVertical,
  IconGift,
  IconHeadphones,
  IconMovie,
  IconPencil,
  IconSchool,
  IconScissors,
  IconShirt,
  IconShoppingBag,
  IconSmoking,
  IconToolsKitchen2,
  IconTrash,
  IconWash,
} from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  formatRupiah,
  type CategoryKey,
  type TiczyTransaction,
} from "@/data/ticzy-data"

export function getCategoryVisual(category: CategoryKey) {
  switch (category) {
    case "food_beverage":
      return {
        icon: <IconToolsKitchen2 className="size-4" />,
        bg: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
      }
    case "cafe_resto":
      return {
        icon: <IconCoffee className="size-4" />,
        bg: "bg-amber-600/15 text-amber-800 dark:text-amber-300",
      }
    case "transportation":
      return {
        icon: <IconCar className="size-4" />,
        bg: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
      }
    case "laundry_cleaning":
      return {
        icon: <IconWash className="size-4" />,
        bg: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
      }
    case "utilities_bills":
      return {
        icon: <IconBolt className="size-4" />,
        bg: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
      }
    case "subscription_entertainment":
      return {
        icon: <IconHeadphones className="size-4" />,
        bg: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
      }
    case "personal_care_beauty":
      return {
        icon: <IconScissors className="size-4" />,
        bg: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
      }
    case "vape_smoking":
      return {
        icon: <IconSmoking className="size-4" />,
        bg: "bg-zinc-500/15 text-zinc-700 dark:text-zinc-300",
      }
    case "shopping_misc":
      return {
        icon: <IconShoppingBag className="size-4" />,
        bg: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
      }
    case "educational_professional":
      return {
        icon: <IconSchool className="size-4" />,
        bg: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
      }
    case "loans_transfers":
      return {
        icon: <IconArrowsLeftRight className="size-4" />,
        bg: "bg-teal-500/15 text-teal-700 dark:text-teal-300",
      }
    case "gift_social":
      return {
        icon: <IconGift className="size-4" />,
        bg: "bg-pink-500/15 text-pink-700 dark:text-pink-300",
      }
    case "electronics_technology":
      return {
        icon: <IconDeviceDesktop className="size-4" />,
        bg: "bg-indigo-600/15 text-indigo-700 dark:text-indigo-300",
      }
    case "clothing_accessories":
      return {
        icon: <IconShirt className="size-4" />,
        bg: "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300",
      }
    case "sports":
      return {
        icon: <IconBarbell className="size-4" />,
        bg: "bg-gray-500/15 text-gray-700 dark:text-gray-300",
      }
    case "movie_film":
      return {
        icon: <IconMovie className="size-4" />,
        bg: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
      }
    case "event":
      return {
        icon: <IconCalendarEvent className="size-4" />,
        bg: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
      }
    case "salary":
      return {
        icon: <IconCash className="size-4" />,
        bg: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
      }
    default:
      return {
        icon: <IconDots className="size-4" />,
        bg: "bg-muted text-muted-foreground",
      }
  }
}

interface TransactionItemRowProps {
  transaction: TiczyTransaction
  selectionMode?: boolean
  isSelected?: boolean
  onToggleSelect?: (id: string) => void
  onStartSelection?: (id: string) => void
  onRowClick?: (tx: TiczyTransaction) => void
  onEdit?: (tx: TiczyTransaction) => void
  onDelete?: (tx: TiczyTransaction) => void
}

export function TransactionItemRow({
  transaction: tx,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
  onStartSelection,
  onRowClick,
  onEdit,
  onDelete,
}: TransactionItemRowProps) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const holdTimerRef = React.useRef<number | null>(null)
  const holdTriggeredRef = React.useRef(false)

  const clearHoldTimer = React.useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }, [])

  React.useEffect(() => {
    return () => clearHoldTimer()
  }, [clearHoldTimer])

  const visual = getCategoryVisual(tx.category)
  const signedValue = tx.type === "income" ? tx.amount : -tx.amount
  const hasActions = Boolean(onEdit || onStartSelection || onDelete)

  return (
    <div
      onClick={() => {
        if (holdTriggeredRef.current) {
          holdTriggeredRef.current = false
          return
        }
        if (selectionMode) {
          onToggleSelect?.(tx.id)
        } else {
          onRowClick?.(tx)
        }
      }}
      onContextMenu={(e) => {
        if (selectionMode || !hasActions) return
        e.preventDefault()
        clearHoldTimer()
        setMenuOpen(true)
      }}
      onPointerDown={(e) => {
        if (selectionMode || !hasActions || e.button !== 0) return
        holdTriggeredRef.current = false
        clearHoldTimer()
        holdTimerRef.current = window.setTimeout(() => {
          holdTriggeredRef.current = true
          if (onStartSelection) {
            onStartSelection(tx.id)
          } else {
            setMenuOpen(true)
          }
          holdTimerRef.current = null
        }, 450)
      }}
      onPointerUp={clearHoldTimer}
      onPointerCancel={clearHoldTimer}
      onPointerLeave={clearHoldTimer}
      className={`flex cursor-pointer select-none items-center justify-between gap-3 px-3 py-2 transition-colors ${
        isSelected
          ? "bg-primary/10 hover:bg-primary/15"
          : "hover:bg-muted/50"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        {selectionMode && (
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => onToggleSelect?.(tx.id)}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Pilih ${tx.title}`}
          />
        )}

        <div
          className={`flex size-8 shrink-0 items-center justify-center rounded-full ${visual.bg}`}
        >
          {visual.icon}
        </div>

        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium leading-snug text-foreground">
            {tx.title}
          </span>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground">
              {tx.dateLabel}
            </span>
            <span
              className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                tx.synced
                  ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              }`}
            >
              {tx.synced ? (
                <>
                  <IconCloudCheck className="size-2.5" />
                  <span>Tersinkron</span>
                </>
              ) : (
                <>
                  <IconCloudOff className="size-2.5" />
                  <span>Belum sinkron</span>
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <span
          className={`text-sm font-semibold tabular-nums ${
            tx.type === "income"
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-foreground"
          }`}
        >
          {formatRupiah(signedValue, tx.type === "income")}
        </span>

        {!selectionMode && hasActions && (
          <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Opsi untuk ${tx.title}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="size-7 rounded-full text-muted-foreground/60 hover:text-foreground"
                />
              }
            >
              <IconDotsVertical className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              onClick={(e) => e.stopPropagation()}
            >
              {onEdit && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation()
                    setMenuOpen(false)
                    onEdit(tx)
                  }}
                >
                  <IconPencil className="size-4" />
                  <span>Edit</span>
                </DropdownMenuItem>
              )}
              {onStartSelection && (
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation()
                    setMenuOpen(false)
                    onStartSelection(tx.id)
                  }}
                >
                  <IconCheckbox className="size-4" />
                  <span>Pilih</span>
                </DropdownMenuItem>
              )}
              {onDelete && (
                <>
                  {(onEdit || onStartSelection) && <DropdownMenuSeparator />}
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={(e) => {
                      e.stopPropagation()
                      setMenuOpen(false)
                      onDelete(tx)
                    }}
                  >
                    <IconTrash className="size-4" />
                    <span>Hapus</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  )
}
