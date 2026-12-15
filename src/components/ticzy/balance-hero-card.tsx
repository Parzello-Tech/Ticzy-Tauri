import * as React from "react"
import {
  IconArrowDown,
  IconArrowUp,
  IconChevronDown,
  IconEye,
  IconEyeOff,
  IconTrendingDown,
  IconTrendingUp,
  IconWallet,
} from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  ACCOUNTS,
  formatRupiah,
  type AccountId,
} from "@/data/ticzy-data"

interface BalanceHeroCardProps {
  selectedAccount: AccountId
  onSelectAccount: (account: AccountId) => void
  totalIncome: number
  totalExpense: number
}

export function BalanceHeroCard({
  selectedAccount,
  onSelectAccount,
  totalIncome,
  totalExpense,
}: BalanceHeroCardProps) {
  const [hideBalance, setHideBalance] = React.useState(false)

  const balance = totalIncome - totalExpense
  const isDeficit = balance < 0
  const currentAccountLabel =
    ACCOUNTS.find((a) => a.id === selectedAccount)?.label ?? "PRIBADI"

  return (
    <Card className="gap-0 rounded-2xl border border-foreground/15 bg-primary py-0 text-primary-foreground shadow-sm">
      <CardContent className="flex flex-col gap-3.5 p-4">
        {/* Top Row: Account Selector & Eye Toggle */}
        <div className="flex items-center justify-between">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 rounded-full border-primary-foreground/25 bg-primary-foreground/10 px-2.5 text-[11px] font-semibold tracking-wider text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground"
                />
              }
            >
              <IconWallet className="size-3.5" />
              <span>{currentAccountLabel}</span>
              <IconChevronDown className="size-3 opacity-80" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {ACCOUNTS.map((acc) => (
                <DropdownMenuItem
                  key={acc.id}
                  onClick={() => onSelectAccount(acc.id)}
                >
                  {acc.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            type="button"
            size="icon"
            variant="secondary"
            onClick={() => setHideBalance((prev) => !prev)}
            aria-label={hideBalance ? "Tampilkan saldo" : "Sembunyikan saldo"}
            className="size-7 rounded-full border border-foreground/15 bg-background text-foreground hover:bg-background/90"
          >
            {hideBalance ? (
              <IconEyeOff className="size-3.5" />
            ) : (
              <IconEye className="size-3.5" />
            )}
          </Button>
        </div>

        {/* Balance Display */}
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-medium tracking-[0.14em] text-primary-foreground/80 uppercase">
            TOTAL SALDO
          </span>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
              {hideBalance ? "••••••••" : formatRupiah(balance)}
            </span>

            <Badge
              variant="outline"
              className={
                isDeficit
                  ? "gap-1 rounded-full border-foreground/20 bg-rose-200 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-rose-950 uppercase"
                  : "gap-1 rounded-full border-foreground/20 bg-emerald-200 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-950 uppercase"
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
          <div className="flex flex-col gap-0.5 rounded-xl border border-foreground/15 bg-emerald-200/95 px-3 py-2 text-emerald-950 dark:bg-emerald-950/70 dark:text-emerald-100">
            <div className="flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase opacity-80">
              <IconArrowDown className="size-3" />
              <span>PEMASUKAN</span>
            </div>
            <span className="text-sm font-bold tabular-nums sm:text-base">
              {hideBalance ? "••••••" : formatRupiah(totalIncome)}
            </span>
          </div>

          <div className="flex flex-col gap-0.5 rounded-xl border border-foreground/15 bg-rose-200/95 px-3 py-2 text-rose-950 dark:bg-rose-950/70 dark:text-rose-100">
            <div className="flex items-center gap-1 text-[10px] font-semibold tracking-wider uppercase opacity-80">
              <IconArrowUp className="size-3" />
              <span>PENGELUARAN</span>
            </div>
            <span className="text-sm font-bold tabular-nums sm:text-base">
              {hideBalance ? "••••••" : formatRupiah(totalExpense)}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
