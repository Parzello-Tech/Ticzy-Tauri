import * as React from "react"
import {
  IconArrowDown,
  IconArrowLeft,
  IconArrowUp,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconLayoutGrid,
} from "@tabler/icons-react"
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts"

import {
  getCategoryVisual,
  TransactionItemRow,
} from "@/components/ticzy/transaction-item-row"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  formatPeriodLabel,
  formatRupiah,
  type CategoryKey,
  type TiczyTransaction,
} from "@/data/ticzy-data"

const MONTH_FULL_ID = [
  "JANUARI",
  "FEBRUARI",
  "MARET",
  "APRIL",
  "MEI",
  "JUNI",
  "JULI",
  "AGUSTUS",
  "SEPTEMBER",
  "OKTOBER",
  "NOVEMBER",
  "DESEMBER",
]

const detailChartConfig = {
  jumlah: {
    label: "Jumlah Transaksi",
    color: "var(--primary)",
  },
} satisfies ChartConfig

function getMonthGroupKeyAndLabel(dateIso: string): {
  monthKey: string
  monthLabel: string
} {
  const [y, m] = dateIso.split("-").map(Number)
  const monthKey = `${y}-${String(m).padStart(2, "0")}`
  const monthName = MONTH_FULL_ID[(m || 1) - 1] ?? "DESEMBER"
  return { monthKey, monthLabel: `${monthName} ${y}` }
}

const CATEGORY_OPTIONS: { id: CategoryKey; label: string }[] = [
  { id: "food", label: "Makanan & Minuman" },
  { id: "coffee", label: "Cafe/Resto" },
  { id: "gym", label: "Olahraga & Gym" },
  { id: "transport", label: "Transportasi" },
  { id: "bills", label: "Tagihan" },
  { id: "shopping", label: "Belanja" },
  { id: "salary", label: "Gaji / Pemasukan" },
  { id: "other", label: "Lainnya" },
]

interface TransactionDetailViewProps {
  title: string
  transactions: TiczyTransaction[]
  onBack: () => void
  onEdit?: (tx: TiczyTransaction) => void
  onDelete?: (tx: TiczyTransaction) => void
  onChangeCategoryAll?: (title: string, category: CategoryKey, categoryLabel: string) => void
}

export function TransactionDetailView({
  title,
  transactions,
  onBack,
  onEdit,
  onDelete,
  onChangeCategoryAll,
}: TransactionDetailViewProps) {
  const [currentPage, setCurrentPage] = React.useState(1)
  const DETAIL_PAGE_SIZE = 20

  const matchingTransactions = React.useMemo(() => {
    const normalized = title.trim().toLowerCase()
    return transactions
      .filter((tx) => tx.title.trim().toLowerCase() === normalized)
      .sort((a, b) => b.dateIso.localeCompare(a.dateIso))
  }, [transactions, title])

  const totalPages = Math.max(
    1,
    Math.ceil(matchingTransactions.length / DETAIL_PAGE_SIZE)
  )
  const safePage = Math.min(currentPage, totalPages)

  React.useEffect(() => {
    setCurrentPage(1)
  }, [title])

  const paginatedMatching = React.useMemo(() => {
    const start = (safePage - 1) * DETAIL_PAGE_SIZE
    return matchingTransactions.slice(start, start + DETAIL_PAGE_SIZE)
  }, [matchingTransactions, safePage])

  const groupedByMonth = React.useMemo(() => {
    const map = new Map<
      string,
      { monthLabel: string; netTotal: number; items: TiczyTransaction[] }
    >()

    for (const tx of paginatedMatching) {
      const { monthKey, monthLabel } = getMonthGroupKeyAndLabel(tx.dateIso)
      const signed = tx.type === "income" ? tx.amount : -tx.amount
      const existing = map.get(monthKey)
      if (existing) {
        existing.netTotal += signed
        existing.items.push(tx)
      } else {
        map.set(monthKey, {
          monthLabel,
          netTotal: signed,
          items: [tx],
        })
      }
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([, group]) => group)
  }, [paginatedMatching])

  const { totalIncome, totalExpense } = React.useMemo(() => {
    return matchingTransactions.reduce(
      (acc, tx) => {
        if (tx.type === "income") acc.totalIncome += tx.amount
        else acc.totalExpense += tx.amount
        return acc
      },
      { totalIncome: 0, totalExpense: 0 }
    )
  }, [matchingTransactions])

  const monthlyChartData = React.useMemo(() => {
    const map = new Map<string, { month: string; jumlah: number }>()

    for (const tx of matchingTransactions) {
      const { monthKey } = getMonthGroupKeyAndLabel(tx.dateIso)
      const label = formatPeriodLabel(monthKey)
      const existing = map.get(monthKey) ?? {
        month: label,
        jumlah: 0,
      }
      existing.jumlah += 1
      map.set(monthKey, existing)
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val)
  }, [matchingTransactions])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between rounded-2xl bg-primary px-3 py-2.5 text-primary-foreground shadow-sm">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={onBack}
          aria-label="Kembali ke beranda"
          className="size-8 rounded-full bg-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/25 hover:text-primary-foreground"
        >
          <IconArrowLeft className="size-4" />
        </Button>

        <div className="flex flex-col items-center text-center">
          <h2 className="text-sm font-bold leading-tight">{title}</h2>
          <span className="text-[10px] font-semibold tracking-[0.14em] opacity-80 uppercase">
            {matchingTransactions.length} TRANSAKSI
          </span>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label="Ubah kategori semua transaksi"
                className="size-8 rounded-full bg-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/25 hover:text-primary-foreground"
              />
            }
          >
            <IconLayoutGrid className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-[11px] font-semibold text-muted-foreground">
                Ubah Kategori ({matchingTransactions.length} item)
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {CATEGORY_OPTIONS.map((cat) => {
                const visual = getCategoryVisual(cat.id)
                const isCurrent =
                  matchingTransactions.length > 0 &&
                  matchingTransactions.every((t) => t.category === cat.id)
                return (
                  <DropdownMenuItem
                    key={cat.id}
                    onClick={() => onChangeCategoryAll?.(title, cat.id, cat.label)}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex size-5 items-center justify-center rounded-full ${visual.bg}`}
                      >
                        {visual.icon}
                      </span>
                      <span>{cat.label}</span>
                    </div>
                    {isCurrent && <IconCheck className="size-3.5 text-primary" />}
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Statistics Chart Card (at top before transaction list) */}
      {monthlyChartData.length > 0 && (
        <Card className="gap-0 overflow-hidden rounded-2xl border border-border/70 bg-card py-0 shadow-none">
          <CardHeader className="flex flex-row items-center justify-between border-b px-4 py-2.5">
            <div className="flex flex-col">
              <CardTitle className="text-[11px] font-bold tracking-[0.12em] text-foreground uppercase">
                FREKUENSI {title.toUpperCase()}
              </CardTitle>
              <CardDescription className="text-[11px]">
                Jumlah transaksi per bulan
              </CardDescription>
            </div>
            <span className="text-[11px] font-medium text-muted-foreground">
              Total {matchingTransactions.length}x
            </span>
          </CardHeader>
          <CardContent className="px-3 pt-3 pb-2.5">
            <ChartContainer
              config={detailChartConfig}
              className="h-[140px] w-full"
            >
              <LineChart
                accessibilityLayer
                data={monthlyChartData}
                margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  tickMargin={8}
                  axisLine={false}
                  fontSize={11}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  fontSize={10}
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      indicator="dot"
                      formatter={(value) => (
                        <div className="flex flex-1 items-center justify-between gap-4">
                          <span className="text-muted-foreground">Jumlah</span>
                          <span className="font-mono font-semibold tabular-nums text-foreground">
                            {value}x transaksi
                          </span>
                        </div>
                      )}
                    />
                  }
                />
                <Line
                  dataKey="jumlah"
                  type="monotone"
                  stroke="var(--color-jumlah)"
                  strokeWidth={2.5}
                  dot={{ fill: "var(--color-jumlah)", r: 3.5 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>
      )}

      {/* Monthly Grouped List */}
      {groupedByMonth.length === 0 ? (
        <Card className="rounded-xl border border-dashed py-0">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Tidak ada transaksi dengan nama "{title}".
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3.5">
          {groupedByMonth.map((group) => {
            const isNegative = group.netTotal < 0
            return (
              <div key={group.monthLabel} className="flex flex-col gap-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {group.monthLabel}
                  </span>

                  <span
                    className={
                      isNegative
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
                        onRowClick={onEdit}
                        onEdit={onEdit}
                        onDelete={onDelete}
                      />
                    ))}
                  </CardContent>
                </Card>
              </div>
            )
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-border/70 bg-card px-3 py-2 text-xs">
              <span className="text-muted-foreground tabular-nums">
                {(safePage - 1) * DETAIL_PAGE_SIZE + 1}–
                {Math.min(
                  safePage * DETAIL_PAGE_SIZE,
                  matchingTransactions.length
                )}{" "}
                dari {matchingTransactions.length}
              </span>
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

      {/* Minimalist Bottom Summary Bar */}
      <div className="sticky bottom-20 z-20 grid grid-cols-2 divide-x divide-border/70 rounded-2xl border border-border/80 bg-card/95 shadow-sm backdrop-blur-md md:bottom-4">
        <div className="flex flex-col gap-0.5 px-4 py-2.5">
          <div className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
            <IconArrowDown className="size-3" />
            <span>PEMASUKAN</span>
          </div>
          <span className="text-sm font-bold tabular-nums text-foreground sm:text-base">
            {formatRupiah(totalIncome)}
          </span>
        </div>

        <div className="flex flex-col gap-0.5 px-4 py-2.5">
          <div className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-rose-600 uppercase dark:text-rose-400">
            <IconArrowUp className="size-3" />
            <span>PENGELUARAN</span>
          </div>
          <span className="text-sm font-bold tabular-nums text-foreground sm:text-base">
            {formatRupiah(totalExpense)}
          </span>
        </div>
      </div>
    </div>
  )
}
