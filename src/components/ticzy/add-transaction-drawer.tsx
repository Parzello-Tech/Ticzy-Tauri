import * as React from "react"
import {
  IconCalendar,
  IconCar,
  IconCash,
  IconCoffee,
  IconFileText,
  IconReceipt,
  IconScissors,
  IconShoppingBag,
  IconSparkles,
  IconToolsKitchen2,
} from "@tabler/icons-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  generateBookUuid,
  type AccountId,
  type CategoryKey,
  type PeriodId,
  type TiczyTransaction,
  type TransactionType,
} from "@/data/ticzy-data"

interface AddTransactionDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  defaultAccount: AccountId
  editingTransaction?: TiczyTransaction | null
  onAdd: (tx: TiczyTransaction) => void
  onUpdate?: (tx: TiczyTransaction) => void
}

interface CategoryOption {
  id: CategoryKey
  label: string
  icon: React.ReactNode
  badgeClass: string
  activePillClass: string
}

const EXPENSE_CATEGORIES: CategoryOption[] = [
  {
    id: "food",
    label: "Makanan & Minuman",
    icon: <IconToolsKitchen2 className="size-4" />,
    badgeClass: "bg-amber-400 text-amber-950",
    activePillClass: "border-foreground/30 bg-amber-400 text-amber-950",
  },
  {
    id: "coffee",
    label: "Cafe/Resto",
    icon: <IconCoffee className="size-4" />,
    badgeClass: "bg-amber-800 text-amber-50",
    activePillClass: "border-foreground/30 bg-amber-800 text-amber-50",
  },
  {
    id: "gym",
    label: "Olahraga & Gym",
    icon: <IconScissors className="size-4" />,
    badgeClass: "bg-emerald-500 text-emerald-950",
    activePillClass: "border-foreground/30 bg-emerald-500 text-emerald-950",
  },
  {
    id: "transport",
    label: "Transportasi",
    icon: <IconCar className="size-4" />,
    badgeClass: "bg-sky-400 text-sky-950",
    activePillClass: "border-foreground/30 bg-sky-400 text-sky-950",
  },
  {
    id: "bills",
    label: "Tagihan",
    icon: <IconReceipt className="size-4" />,
    badgeClass: "bg-rose-400 text-rose-950",
    activePillClass: "border-foreground/30 bg-rose-400 text-rose-950",
  },
  {
    id: "shopping",
    label: "Belanja",
    icon: <IconShoppingBag className="size-4" />,
    badgeClass: "bg-violet-400 text-violet-950",
    activePillClass: "border-foreground/30 bg-violet-400 text-violet-950",
  },
  {
    id: "other",
    label: "Lainnya",
    icon: <IconSparkles className="size-4" />,
    badgeClass: "bg-muted text-foreground",
    activePillClass:
      "border-foreground/30 bg-secondary text-secondary-foreground",
  },
]

const INCOME_CATEGORIES: CategoryOption[] = [
  {
    id: "salary",
    label: "Gaji / Pemasukan",
    icon: <IconCash className="size-4" />,
    badgeClass: "bg-emerald-400 text-emerald-950",
    activePillClass: "border-foreground/30 bg-emerald-400 text-emerald-950",
  },
  {
    id: "other",
    label: "Lainnya",
    icon: <IconSparkles className="size-4" />,
    badgeClass: "bg-muted text-foreground",
    activePillClass:
      "border-foreground/30 bg-secondary text-secondary-foreground",
  },
]

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
]
const DAY_SHORT_ID = ["MIN", "SEN", "SEL", "RAB", "KAM", "JUM", "SAB"]

function formatDateMeta(isoDate: string): {
  dateLabel: string
  groupLabel: string
  periodId: Exclude<PeriodId, "semua">
} {
  const [y, m, d] = isoDate.split("-").map(Number)
  const dateObj = new Date(y, (m || 1) - 1, d || 1)
  const monthName = MONTH_SHORT_ID[dateObj.getMonth()] ?? "Des"
  const dayName = DAY_SHORT_ID[dateObj.getDay()] ?? "SEN"

  const dateLabel = `${dateObj.getDate()} ${monthName} ${dateObj.getFullYear()}`
  let groupLabel = `${dayName}, ${dateObj.getDate()} ${monthName.toUpperCase()}`
  if (isoDate === "2026-12-15") groupLabel = "HARI INI"
  else if (isoDate === "2026-12-14") groupLabel = "KEMARIN"

  let periodId: Exclude<PeriodId, "semua"> = "des-26"
  if (m === 9) periodId = "sep-26"
  else if (m === 10) periodId = "okt-26"
  else if (m === 11) periodId = "nov-26"

  return { dateLabel, groupLabel, periodId }
}

export function AddTransactionDrawer({
  open,
  onOpenChange,
  defaultAccount,
  editingTransaction,
  onAdd,
  onUpdate,
}: AddTransactionDrawerProps) {
  const [title, setTitle] = React.useState("")
  const [amountInput, setAmountInput] = React.useState("")
  const [dateIso, setDateIso] = React.useState("2026-12-15")
  const [type, setType] = React.useState<TransactionType>("expense")
  const [category, setCategory] = React.useState<CategoryKey>("food")
  const dateInputRef = React.useRef<HTMLInputElement>(null)

  const isEditing = Boolean(editingTransaction)

  React.useEffect(() => {
    if (!open) return
    if (editingTransaction) {
      setTitle(editingTransaction.title)
      setAmountInput(
        new Intl.NumberFormat("id-ID").format(editingTransaction.amount)
      )
      setDateIso(editingTransaction.dateIso)
      setType(editingTransaction.type)
      setCategory(editingTransaction.category)
    } else {
      setTitle("")
      setAmountInput("")
      setDateIso("2026-12-15")
      setType("expense")
      setCategory("food")
    }
  }, [open, editingTransaction])

  const categories =
    type === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES
  const selectedCategoryObj =
    categories.find((c) => c.id === category) ?? categories[0]

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType)
    setCategory(nextType === "expense" ? "food" : "salary")
  }

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "")
    if (!digits) {
      setAmountInput("")
      return
    }
    setAmountInput(new Intl.NumberFormat("id-ID").format(Number(digits)))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const parsedAmount = Number(amountInput.replace(/\D/g, ""))
    if (!title.trim() || !parsedAmount || parsedAmount <= 0) {
      toast.error("Mohon isi keterangan transaksi dan nominal yang valid.")
      return
    }

    const { dateLabel, groupLabel, periodId } = formatDateMeta(dateIso)

    if (editingTransaction && onUpdate) {
      const updatedTx: TiczyTransaction = {
        ...editingTransaction,
        title: title.trim(),
        amount: parsedAmount,
        type,
        category: selectedCategoryObj.id,
        dateIso,
        dateLabel,
        groupLabel,
        periodId,
      }
      onUpdate(updatedTx)
      toast.success(`Transaksi "${updatedTx.title}" berhasil diperbarui.`)
    } else {
      const newTx: TiczyTransaction = {
        id: generateBookUuid(),
        title: title.trim(),
        amount: parsedAmount,
        type,
        category: selectedCategoryObj.id,
        dateIso,
        dateLabel,
        groupLabel,
        periodId,
        accountId: defaultAccount,
        synced: true,
      }
      onAdd(newTx)
      toast.success(`Transaksi "${newTx.title}" berhasil dicatat.`)
    }

    onOpenChange(false)
  }

  const { dateLabel } = formatDateMeta(dateIso)

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="pb-6">
        <div className="mx-auto w-full max-w-md px-4">
          <DrawerHeader className="px-0 pb-4 pt-2 text-center">
            <DrawerTitle className="text-center text-xs font-bold tracking-[0.16em] text-foreground uppercase">
              {isEditing ? "EDIT TRANSAKSI" : "TAMBAH TRANSAKSI"}
            </DrawerTitle>
          </DrawerHeader>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Type Selector Pills */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleTypeChange("expense")}
                className={`h-10 rounded-full border text-xs font-bold tracking-wider uppercase ${
                  type === "expense"
                    ? "border-rose-300 bg-rose-200 text-rose-950 hover:bg-rose-200/90 hover:text-rose-950 dark:border-rose-400/50 dark:bg-rose-500/25 dark:text-rose-100 dark:hover:bg-rose-500/35 dark:hover:text-rose-100"
                    : "border-border bg-transparent text-foreground hover:bg-muted"
                }`}
              >
                PENGELUARAN
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleTypeChange("income")}
                className={`h-10 rounded-full border text-xs font-bold tracking-wider uppercase ${
                  type === "income"
                    ? "border-emerald-300 bg-emerald-200 text-emerald-950 hover:bg-emerald-200/90 hover:text-emerald-950 dark:border-emerald-400/50 dark:bg-emerald-500/25 dark:text-emerald-100 dark:hover:bg-emerald-500/35 dark:hover:text-emerald-100"
                    : "border-border bg-transparent text-foreground hover:bg-muted"
                }`}
              >
                PEMASUKAN
              </Button>
            </div>

            {/* Grouped Form Card */}
            <div className="overflow-hidden rounded-2xl border border-foreground/25 bg-card divide-y divide-border/80">
              {/* Row 1: Tanggal */}
              <div
                onClick={() => dateInputRef.current?.showPicker?.()}
                className="relative flex cursor-pointer items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-accent/30"
              >
                <div className="flex items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                    <IconCalendar className="size-4" />
                  </div>
                  <span className="text-sm text-muted-foreground">Tanggal</span>
                </div>

                <div className="flex items-center">
                  <span className="text-sm font-semibold text-foreground">
                    {dateLabel}
                  </span>
                  <input
                    ref={dateInputRef}
                    type="date"
                    value={dateIso}
                    onChange={(e) => {
                      if (e.target.value) setDateIso(e.target.value)
                    }}
                    aria-label="Tanggal transaksi"
                    className="sr-only"
                  />
                </div>
              </div>

              {/* Row 2: Keterangan Transaksi */}
              <div className="flex items-center gap-3 px-4 py-2.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <IconFileText className="size-4" />
                </div>
                <Input
                  id="tx-title"
                  placeholder="Keterangan Transaksi"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 border-0 bg-transparent px-0 text-sm font-medium shadow-none focus-visible:ring-0"
                />
              </div>

              {/* Row 3: Kategori */}
              <div className="flex items-start gap-3 px-4 py-3.5">
                <div
                  className={`mt-1 flex size-9 shrink-0 items-center justify-center rounded-full border border-foreground/20 ${selectedCategoryObj.badgeClass}`}
                >
                  {selectedCategoryObj.icon}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="text-[10px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                    KATEGORI
                  </span>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {categories.map((cat) => {
                      const active = selectedCategoryObj.id === cat.id
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCategory(cat.id)}
                          className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            active
                              ? cat.activePillClass
                              : "border-foreground/20 bg-background text-foreground hover:bg-accent"
                          }`}
                        >
                          {cat.icon}
                          <span>{cat.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Nominal Section */}
            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="tx-amount"
                className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase"
              >
                NOMINAL
              </Label>
              <div className="flex items-center gap-2 rounded-2xl border border-foreground/25 bg-card px-4 py-2.5">
                <span className="text-xl font-bold text-foreground">Rp</span>
                <Input
                  id="tx-amount"
                  inputMode="numeric"
                  placeholder="0"
                  value={amountInput}
                  onChange={handleAmountChange}
                  className="h-9 border-0 bg-transparent px-0 text-xl font-bold tabular-nums shadow-none focus-visible:ring-0"
                />
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="mt-1 h-12 w-full rounded-full bg-primary text-xs font-bold tracking-[0.16em] text-primary-foreground uppercase hover:bg-primary/90"
            >
              {isEditing ? "SIMPAN PERUBAHAN" : "SIMPAN TRANSAKSI"}
            </Button>
          </form>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
