import * as React from "react"
import {
  IconArrowDown,
  IconArrowUp,
  IconChevronDown,
  IconEye,
  IconEyeOff,
  IconSettings,
  IconTrendingDown,
  IconTrendingUp,
} from "@tabler/icons-react"

import { BookIcon } from "@/components/ticzy/book-icon"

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
  formatRupiah,
  type AccountBook,
  type AccountId,
} from "@/data/ticzy-data"

interface BalanceHeroCardProps {
  books?: AccountBook[]
  selectedAccount: AccountId
  onSelectAccount: (account: AccountId) => void
  onOpenManageBooks?: () => void
  totalIncome: number
  totalExpense: number
}

export function BalanceHeroCard({
  books = ACCOUNTS,
  selectedAccount,
  onSelectAccount,
  onOpenManageBooks,
  totalIncome,
  totalExpense,
}: BalanceHeroCardProps) {
  const [hideBalance, setHideBalance] = React.useState(false)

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
      </CardContent>
    </Card>
  )
}
