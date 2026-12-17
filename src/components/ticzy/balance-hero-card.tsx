import * as React from "react"
import {
  IconArrowDown,
  IconArrowUp,
  IconChartArea,
  IconChartBar,
  IconChevronDown,
  IconEye,
  IconEyeOff,
  IconSettings,
  IconShare2,
  IconTrendingDown,
  IconTrendingUp,
} from "@tabler/icons-react"

import { BookIcon } from "@/components/ticzy/book-icon"
import { MonthlyCashflowChart } from "@/components/ticzy/monthly-cashflow-chart"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  ACCOUNTS,
  CURRENT_MONTH_ID,
  formatRupiah,
  type AccountBook,
  type AccountId,
  type PeriodId,
  type TiczyTransaction,
} from "@/data/ticzy-data"

interface BalanceHeroCardProps {
  books?: AccountBook[]
  selectedAccount: AccountId
  onSelectAccount: (account: AccountId) => void
  onOpenManageBooks?: () => void
  onOpenShare?: () => void
  totalIncome: number
  totalExpense: number
  transactions?: TiczyTransaction[]
  selectedPeriod?: PeriodId
}

export function BalanceHeroCard({
  books = ACCOUNTS,
  selectedAccount,
  onSelectAccount,
  onOpenManageBooks,
  onOpenShare,
  totalIncome,
  totalExpense,
  transactions = [],
  selectedPeriod = CURRENT_MONTH_ID,
}: BalanceHeroCardProps) {
  const [hideBalance, setHideBalance] = React.useState(false)
  const [cashflowOpen, setCashflowOpen] = React.useState(() => {
    if (typeof window === "undefined") return false
    return window.innerWidth >= 768
  })
  const [chartMode, setChartMode] = React.useState<"bar" | "area">("bar")

  const balance = totalIncome - totalExpense
  const isDeficit = balance < 0
  const currentAccount = books.find((a) => a.id === selectedAccount) ?? books[0]
  const currentAccountLabel = currentAccount?.label ?? "PRIBADI"

  return (
    <Card className="gap-0 rounded-2xl border-0 bg-primary py-0 text-primary-foreground shadow-sm">
      <CardContent className="flex flex-col gap-3.5 p-4">
        {/* Top Row: Account Selector & Eye Toggle */}
        <div className="flex items-center justify-between">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 rounded-full bg-primary-foreground/12 px-2.5 text-[11px] font-semibold tracking-wider text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground"
                />
              }
            >
              <span
                className="flex size-4 shrink-0 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: currentAccount?.color ?? "#1E88E5" }}
              >
                <BookIcon icon={currentAccount?.icon ?? "wallet"} className="size-2.5" />
              </span>
              <span>{currentAccountLabel}</span>
              <IconChevronDown className="size-3 opacity-80" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="min-w-44">
              {books.map((acc) => (
                <DropdownMenuItem
                  key={acc.id}
                  onClick={() => onSelectAccount(acc.id)}
                  className="flex items-center gap-2.5"
                >
                  <span
                    className="flex size-6 shrink-0 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: acc.color ?? "#1E88E5" }}
                  >
                    <BookIcon icon={acc.icon} className="size-3.5" />
                  </span>
                  <span className="truncate font-medium">{acc.label}</span>
                </DropdownMenuItem>
              ))}
              {onOpenManageBooks && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={onOpenManageBooks}
                    className="font-semibold text-foreground"
                  >
                    <IconSettings className="size-4" />
                    <span>Kelola Buku</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => setHideBalance((prev) => !prev)}
              aria-label={hideBalance ? "Tampilkan saldo" : "Sembunyikan saldo"}
              className="size-7 rounded-full bg-primary-foreground/12 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground"
            >
              {hideBalance ? (
                <IconEyeOff className="size-3.5" />
              ) : (
                <IconEye className="size-3.5" />
              )}
            </Button>

            {onOpenShare && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={onOpenShare}
                aria-label="Bagikan laporan keuangan"
                className="size-7 rounded-full bg-primary-foreground/12 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground"
              >
                <IconShare2 className="size-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Balance Display */}
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium tracking-[0.12em] text-primary-foreground/75 uppercase">
            TOTAL SALDO
          </span>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
              {hideBalance ? "••••••••" : formatRupiah(balance)}
            </span>

            <Badge
              variant="secondary"
              className={
                isDeficit
                  ? "gap-1 rounded-full border-0 bg-rose-200/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-rose-950 uppercase"
                  : "gap-1 rounded-full border-0 bg-emerald-200/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-950 uppercase"
              }
            >
              {isDeficit ? (
                <IconTrendingDown className="size-3" />
              ) : (
                <IconTrendingUp className="size-3" />
              )}
              <span>{isDeficit ? "DEFISIT" : "SURPLUS"}</span>
            </Badge>
          </div>
        </div>

        {/* Income & Expense Sub-cards */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-0.5 rounded-xl bg-neutral-950/75 px-3 py-2 text-white">
            <div className="flex items-center gap-1 text-[10px] font-medium tracking-wider text-emerald-300 uppercase">
              <IconArrowDown className="size-3" />
              <span>PEMASUKAN</span>
            </div>
            <span className="text-sm font-bold tabular-nums sm:text-base">
              {hideBalance ? "••••••" : formatRupiah(totalIncome)}
            </span>
          </div>

          <div className="flex flex-col gap-0.5 rounded-xl bg-neutral-950/75 px-3 py-2 text-white">
            <div className="flex items-center gap-1 text-[10px] font-medium tracking-wider text-rose-300 uppercase">
              <IconArrowUp className="size-3" />
              <span>PENGELUARAN</span>
            </div>
            <span className="text-sm font-bold tabular-nums sm:text-base">
              {hideBalance ? "••••••" : formatRupiah(totalExpense)}
            </span>
          </div>
        </div>

        {/* Minimalist Collapsible Cashflow Section */}
        <div className="flex flex-col">
          <div
            aria-hidden={!cashflowOpen}
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
              cashflowOpen
                ? "grid-rows-[1fr] opacity-100"
                : "pointer-events-none grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <div className="mb-2 rounded-xl bg-neutral-950/65 p-2.5 text-white">
                <div className="mb-2 flex items-center justify-between gap-2 px-1">
                  <span className="text-[11px] font-semibold tracking-wider text-white/85 uppercase">
                    Arus Kas
                  </span>
                  <div className="flex items-center gap-0.5 rounded-full bg-white/10 p-0.5">
                    <button
                      type="button"
                      tabIndex={cashflowOpen ? 0 : -1}
                      onClick={() => setChartMode("bar")}
                      aria-label="Tampilan Bar Chart"
                      className={`flex size-6 items-center justify-center rounded-full transition-colors ${
                        chartMode === "bar"
                          ? "bg-white text-neutral-950"
                          : "text-white/75 hover:text-white"
                      }`}
                    >
                      <IconChartBar className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      tabIndex={cashflowOpen ? 0 : -1}
                      onClick={() => setChartMode("area")}
                      aria-label="Tampilan Area Chart"
                      className={`flex size-6 items-center justify-center rounded-full transition-colors ${
                        chartMode === "area"
                          ? "bg-white text-neutral-950"
                          : "text-white/75 hover:text-white"
                      }`}
                    >
                      <IconChartArea className="size-3.5" />
                    </button>
                  </div>
                </div>

                <MonthlyCashflowChart
                  embedded
                  chartModeOverride={chartMode}
                  transactions={transactions}
                  selectedAccount={selectedAccount}
                  selectedPeriod={selectedPeriod}
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCashflowOpen((prev) => !prev)}
            aria-expanded={cashflowOpen}
            aria-label={cashflowOpen ? "Sembunyikan arus kas" : "Tampilkan arus kas"}
            className="flex w-full items-center justify-center py-0.5 text-primary-foreground/75 transition-colors hover:text-primary-foreground"
          >
            <IconChevronDown
              className={`size-4 transition-transform duration-300 ease-out ${
                cashflowOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </CardContent>
    </Card>
  )
}
