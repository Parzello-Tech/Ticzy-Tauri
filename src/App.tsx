import * as React from "react"
import {
  IconDeviceDesktop,
  IconMoon,
  IconPlus,
  IconSparkles,
  IconSun,
  IconTrendingDown,
  IconUser,
} from "@tabler/icons-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"

import { AppSidebar } from "@/components/app-sidebar"
import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import type { TiczyTab } from "@/components/nav-main"
import { SiteHeader } from "@/components/site-header"
import { AddTransactionDrawer } from "@/components/ticzy/add-transaction-drawer"
import { BalanceHeroCard } from "@/components/ticzy/balance-hero-card"
import { MobileBottomNav } from "@/components/ticzy/mobile-bottom-nav"
import { MonthlyCashflowChart } from "@/components/ticzy/monthly-cashflow-chart"
import { PeriodFilter } from "@/components/ticzy/period-filter"
import { TransactionDetailView } from "@/components/ticzy/transaction-detail-view"
import {
  TransactionHistory,
  type TypeFilter,
} from "@/components/ticzy/transaction-history"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  ACCOUNTS,
  formatRupiah,
  INITIAL_TRANSACTIONS,
  TODAY_ISO,
  type AccountId,
  type CategoryKey,
  type PeriodId,
  type TiczyTransaction,
} from "@/data/ticzy-data"

export function App() {
  const { theme, setTheme } = useTheme()
  const [activeTab, setActiveTab] = React.useState<TiczyTab>("beranda")
  const [selectedAccount, setSelectedAccount] =
    React.useState<AccountId>("pribadi")
  const [selectedPeriod, setSelectedPeriod] =
    React.useState<PeriodId>("des-26")
  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>("semua")
  const [transactions, setTransactions] =
    React.useState<TiczyTransaction[]>(INITIAL_TRANSACTIONS)
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [editingTransaction, setEditingTransaction] =
    React.useState<TiczyTransaction | null>(null)
  const [detailTitle, setDetailTitle] = React.useState<string | null>(null)

  const periodTransactions = React.useMemo(() => {
    return transactions.filter((tx) => {
      const matchAccount = tx.accountId === selectedAccount
      const matchPeriod =
        selectedPeriod === "semua"
          ? true
          : selectedPeriod === "hari-ini"
            ? tx.dateIso === TODAY_ISO
            : tx.periodId === selectedPeriod
      return matchAccount && matchPeriod
    })
  }, [transactions, selectedAccount, selectedPeriod])

  const filteredTransactions = React.useMemo(() => {
    if (typeFilter === "semua") return periodTransactions
    return periodTransactions.filter((tx) => tx.type === typeFilter)
  }, [periodTransactions, typeFilter])

  const { totalIncome, totalExpense } = React.useMemo(() => {
    return periodTransactions.reduce(
      (acc, tx) => {
        if (tx.type === "income") acc.totalIncome += tx.amount
        else acc.totalExpense += tx.amount
        return acc
      },
      { totalIncome: 0, totalExpense: 0 }
    )
  }, [periodTransactions])

  const categoryTotals = React.useMemo(() => {
    const map = new Map<string, number>()
    for (const tx of periodTransactions) {
      if (tx.type === "expense") {
        map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount)
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1])
  }, [periodTransactions])

  const handleAddTransaction = (newTx: TiczyTransaction) => {
    setTransactions((prev) => [newTx, ...prev])
  }

  const handleUpdateTransaction = (updatedTx: TiczyTransaction) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === updatedTx.id ? updatedTx : tx))
    )
    setEditingTransaction(null)
  }

  const handleDeleteTransaction = (targetTx: TiczyTransaction) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== targetTx.id))
    toast.success(`Transaksi "${targetTx.title}" dihapus.`, {
      action: {
        label: "Urungkan",
        onClick: () => setTransactions((prev) => [targetTx, ...prev]),
      },
    })
  }

  const handleDeleteMany = (ids: string[]) => {
    const idSet = new Set(ids)
    const removed = transactions.filter((tx) => idSet.has(tx.id))
    setTransactions((prev) => prev.filter((tx) => !idSet.has(tx.id)))
    toast.success(`${removed.length} transaksi berhasil dihapus.`, {
      action: {
        label: "Urungkan",
        onClick: () => setTransactions((prev) => [...removed, ...prev]),
      },
    })
  }

  const handleChangeCategoryAll = (
    targetTitle: string,
    newCategory: CategoryKey,
    categoryLabel: string
  ) => {
    const normalized = targetTitle.trim().toLowerCase()
    let updatedCount = 0
    setTransactions((prev) =>
      prev.map((tx) => {
        if (
          tx.accountId === selectedAccount &&
          tx.title.trim().toLowerCase() === normalized
        ) {
          updatedCount += 1
          return { ...tx, category: newCategory }
        }
        return tx
      })
    )
    toast.success(
      `Kategori ${updatedCount} transaksi "${targetTitle}" diubah ke ${categoryLabel}.`
    )
  }

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(transactions, null, 2)], {
      type: "application/json",
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "ticzy-transactions.json"
    link.click()
    URL.revokeObjectURL(url)
    toast.success("Data transaksi berhasil diekspor ke JSON.")
  }

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!Array.isArray(parsed)) {
        toast.error("Format JSON tidak valid (harus berupa array transaksi).")
        return
      }
      setTransactions(parsed as TiczyTransaction[])
      toast.success(`${parsed.length} transaksi berhasil diimpor.`)
    } catch {
      toast.error("Gagal membaca file JSON.")
    }
  }

  const openAddDrawer = () => {
    setEditingTransaction(null)
    setDrawerOpen(true)
  }

  const openEditDrawer = (tx: TiczyTransaction) => {
    setEditingTransaction(tx)
    setDrawerOpen(true)
  }

  const handleSelectTab = (tab: TiczyTab) => {
    setActiveTab(tab)
    setDetailTitle(null)
  }

  return (
    <TooltipProvider>
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 60)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as React.CSSProperties
        }
      >
        <AppSidebar
          variant="inset"
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onAddTransaction={openAddDrawer}
          selectedAccount={selectedAccount}
          onSelectAccount={setSelectedAccount}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
        />
        <SidebarInset>
          <SiteHeader />

          <div className="flex flex-1 flex-col pb-20 md:pb-6">
            <div className="mx-auto w-full max-w-6xl px-4 py-4 lg:px-6">
              {activeTab === "beranda" && detailTitle ? (
                <TransactionDetailView
                  title={detailTitle}
                  transactions={transactions.filter(
                    (tx) => tx.accountId === selectedAccount
                  )}
                  onBack={() => setDetailTitle(null)}
                  onEdit={openEditDrawer}
                  onDelete={handleDeleteTransaction}
                  onChangeCategoryAll={handleChangeCategoryAll}
                />
              ) : activeTab === "beranda" && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                  {/* Left Column: Balance + Cashflow Chart (sticky on desktop) */}
                  <div className="flex flex-col gap-4 lg:sticky lg:top-4 lg:col-span-5">
                    <BalanceHeroCard
                      selectedAccount={selectedAccount}
                      onSelectAccount={setSelectedAccount}
                      totalIncome={totalIncome}
                      totalExpense={totalExpense}
                    />

                    <MonthlyCashflowChart
                      transactions={transactions}
                      selectedAccount={selectedAccount}
                      selectedPeriod={selectedPeriod}
                    />
                  </div>

                  {/* Right Column: Period Filter + Compact Transaction History */}
                  <div className="flex flex-col gap-4 lg:col-span-7">
                    <PeriodFilter
                      selectedPeriod={selectedPeriod}
                      onSelectPeriod={setSelectedPeriod}
                    />

                    <TransactionHistory
                      transactions={filteredTransactions}
                      typeFilter={typeFilter}
                      onTypeFilterChange={setTypeFilter}
                      enablePagination={selectedPeriod === "semua"}
                      onAddTransaction={openAddDrawer}
                      onSelectTitle={setDetailTitle}
                      onEdit={openEditDrawer}
                      onDelete={handleDeleteTransaction}
                      onDeleteMany={handleDeleteMany}
                    />
                  </div>
                </div>
              )}

              {activeTab === "kategori" && (
                <section className="mx-auto flex max-w-3xl flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-3.5 w-1 rounded-full bg-foreground" />
                      <h2 className="text-xs font-bold tracking-[0.14em] uppercase">
                        RINGKASAN KATEGORI
                      </h2>
                    </div>
                    <Badge variant="outline" className="rounded-full">
                      {ACCOUNTS.find((a) => a.id === selectedAccount)?.label}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {categoryTotals.map(([cat, total]) => (
                      <Card key={cat} className="rounded-xl">
                        <CardContent className="flex items-center justify-between p-3.5">
                          <span className="text-sm font-semibold capitalize">
                            {cat}
                          </span>
                          <span className="text-sm font-bold tabular-nums">
                            {formatRupiah(-total)}
                          </span>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </section>
              )}

              {activeTab === "insight" && (
                <section className="mx-auto flex max-w-4xl flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-1 rounded-full bg-foreground" />
                    <h2 className="text-xs font-bold tracking-[0.14em] uppercase">
                      SMART INSIGHT
                    </h2>
                  </div>

                  <Card className="rounded-xl">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-base">
                        {totalIncome - totalExpense < 0 ? (
                          <IconTrendingDown className="size-5 text-rose-500" />
                        ) : (
                          <IconSparkles className="size-5 text-emerald-500" />
                        )}
                        <span>Analisis Arus Kas</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-muted-foreground">
                      {totalIncome - totalExpense < 0
                        ? `Pengeluaranmu pada periode ini sebesar ${formatRupiah(totalExpense)} dengan pemasukan ${formatRupiah(totalIncome)}. Pertimbangkan untuk meninjau kategori pengeluaran terbesar.`
                        : `Saldo bersihmu positif sebesar ${formatRupiah(totalIncome - totalExpense)}. Arus kas bulan ini terjaga dengan baik.`}
                    </CardContent>
                  </Card>

                  <ChartAreaInteractive />
                </section>
              )}

              {activeTab === "profil" && (
                <section className="mx-auto flex max-w-2xl flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-1 rounded-full bg-foreground" />
                    <h2 className="text-xs font-bold tracking-[0.14em] uppercase">
                      PROFIL & DOMPET
                    </h2>
                  </div>

                  <Card className="rounded-xl">
                    <CardContent className="flex items-center gap-4 p-4">
                      <div className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <IconUser className="size-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold">
                          Pengguna Ticzy
                        </span>
                        <span className="text-xs text-muted-foreground">
                          pribadi@ticzy.app • Tersinkronisasi
                        </span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-xl">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-semibold">
                        Tema Tampilan
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-3 gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={theme === "light" ? "default" : "outline"}
                        onClick={() => setTheme("light")}
                        className="rounded-lg"
                      >
                        <IconSun className="size-4" />
                        <span>Terang</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={theme === "dark" ? "default" : "outline"}
                        onClick={() => setTheme("dark")}
                        className="rounded-lg"
                      >
                        <IconMoon className="size-4" />
                        <span>Gelap</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          !theme || theme === "system" ? "default" : "outline"
                        }
                        onClick={() => setTheme("system")}
                        className="rounded-lg"
                      >
                        <IconDeviceDesktop className="size-4" />
                        <span>Sistem</span>
                      </Button>
                    </CardContent>
                  </Card>
                </section>
              )}
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>

      {/* Floating Action Button (+) on mobile only */}
      <Button
        type="button"
        size="icon"
        onClick={openAddDrawer}
        aria-label="Tambah Transaksi"
        className="fixed right-5 bottom-20 z-40 size-13 rounded-full border-2 border-foreground/15 bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 md:hidden"
      >
        <IconPlus className="size-5" />
      </Button>

      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      <AddTransactionDrawer
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open)
          if (!open) setEditingTransaction(null)
        }}
        defaultAccount={selectedAccount}
        editingTransaction={editingTransaction}
        onAdd={handleAddTransaction}
        onUpdate={handleUpdateTransaction}
      />

      <Toaster />
    </TooltipProvider>
  )
}

export default App
