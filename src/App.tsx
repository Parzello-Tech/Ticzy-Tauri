import * as React from "react"
import { invoke } from "@tauri-apps/api/core"
import { save } from "@tauri-apps/plugin-dialog"
import {
  IconDeviceDesktop,
  IconMoon,
  IconPlus,
  IconShare,
  IconSun,
  IconUser,
} from "@tabler/icons-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"

import { AppSidebar } from "@/components/app-sidebar"
import type { TiczyTab } from "@/components/nav-main"
import { SiteHeader } from "@/components/site-header"
import { AddTransactionDrawer } from "@/components/ticzy/add-transaction-drawer"
import { AuthView, type AuthUser } from "@/components/ticzy/auth-view"
import { BalanceHeroCard } from "@/components/ticzy/balance-hero-card"
import { CategoryDetailView } from "@/components/ticzy/category-detail-view"
import { CategoryView } from "@/components/ticzy/category-view"
import { FinancialRecapView } from "@/components/ticzy/financial-recap-view"
import {
  ImportExportView,
  type ImportSummary,
} from "@/components/ticzy/import-export-view"
import { ManageBooksView } from "@/components/ticzy/manage-books-view"
import { MobileBottomNav } from "@/components/ticzy/mobile-bottom-nav"
import { MonthlyCashflowChart } from "@/components/ticzy/monthly-cashflow-chart"
import { OnboardingView } from "@/components/ticzy/onboarding-view"
import { PeriodFilter } from "@/components/ticzy/period-filter"
import { ResponsiveDialog } from "@/components/ticzy/responsive-dialog"
import { SettingsView } from "@/components/ticzy/settings-view"
import { SupabaseSyncView } from "@/components/ticzy/supabase-sync-view"
import { TransactionDetailView } from "@/components/ticzy/transaction-detail-view"
import {
  TransactionHistory,
  type TypeFilter,
} from "@/components/ticzy/transaction-history"
import {
  dbAddBook,
  dbClearBookTransactions,
  dbDeleteBook,
  dbInsertTransaction,
  dbRestoreTransactions,
  dbSoftDeleteTransactions,
  dbUpdateBook,
  dbUpdateCategoryForTitle,
  dbUpdateTransaction,
  dbUpsertTransactions,
  loadAppData,
  saveFallback,
} from "@/lib/db"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  ACCOUNTS,
  CURRENT_MONTH_ID,
  DEFAULT_BOOK_ID,
  generateBookUuid,
  getAvailableMonthPeriods,
  INITIAL_TRANSACTIONS,
  parseBackupTransactions,
  serializeBackupTransactions,
  type AccountBook,
  type AccountId,
  type CategoryKey,
  type PeriodId,
  type TiczyTransaction,
  type BackupTransactionItem,
} from "@/data/ticzy-data"

const ONBOARDING_STORAGE_KEY = "ticzy_onboarding_done"
const AUTH_SESSION_STORAGE_KEY = "ticzy_auth_session"

function readInitialOnboardingDone(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === "1"
  } catch {
    return false
  }
}

function readInitialAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AuthUser
    return parsed && typeof parsed.id === "string" ? parsed : null
  } catch {
    return null
  }
}

export function App() {
  const { theme, setTheme } = useTheme()
  const [onboardingDone, setOnboardingDone] = React.useState<boolean>(
    readInitialOnboardingDone
  )
  const [authUser, setAuthUser] = React.useState<AuthUser | null>(
    readInitialAuthUser
  )
  const [activeTab, setActiveTab] = React.useState<TiczyTab>("beranda")
  const [books, setBooks] = React.useState<AccountBook[]>(ACCOUNTS)
  const [selectedAccount, setSelectedAccount] =
    React.useState<AccountId>(DEFAULT_BOOK_ID)
  const [selectedPeriod, setSelectedPeriod] =
    React.useState<PeriodId>(CURRENT_MONTH_ID)
  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>("semua")
  const [transactions, setTransactions] =
    React.useState<TiczyTransaction[]>(INITIAL_TRANSACTIONS)
  const [dbReady, setDbReady] = React.useState(false)

  React.useEffect(() => {
    let active = true
    loadAppData()
      .then((data) => {
        if (!active) return
        setBooks(data.books)
        setTransactions(data.transactions)
        setDbReady(true)
      })
      .catch((err) => {
        console.error("Gagal memuat database SQLite:", err)
        setDbReady(true)
      })
    return () => {
      active = false
    }
  }, [])

  React.useEffect(() => {
    if (!dbReady) return
    saveFallback(books, transactions)
  }, [books, transactions, dbReady])
  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [editingTransaction, setEditingTransaction] =
    React.useState<TiczyTransaction | null>(null)
  const [detailTitle, setDetailTitle] = React.useState<string | null>(null)
  const [selectedCategoryDetail, setSelectedCategoryDetail] =
    React.useState<CategoryKey | null>(null)
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const [booksOpen, setBooksOpen] = React.useState(false)
  const [importExportOpen, setImportExportOpen] = React.useState(false)
  const [syncOpen, setSyncOpen] = React.useState(false)
  const [shareComingSoonOpen, setShareComingSoonOpen] = React.useState(false)

  const monthPeriods = React.useMemo(() => {
    return getAvailableMonthPeriods(transactions, selectedAccount)
  }, [transactions, selectedAccount])

  React.useEffect(() => {
    if (selectedPeriod === "semua") return
    if (monthPeriods.length === 0) return
    const exists = monthPeriods.some((p) => p.id === selectedPeriod)
    if (!exists) {
      const hasCurrent = monthPeriods.some((p) => p.id === CURRENT_MONTH_ID)
      setSelectedPeriod(
        hasCurrent
          ? CURRENT_MONTH_ID
          : monthPeriods[monthPeriods.length - 1].id
      )
    }
  }, [monthPeriods, selectedPeriod])

  const periodTransactions = React.useMemo(() => {
    return transactions.filter((tx) => {
      const matchAccount = tx.accountId === selectedAccount
      const matchPeriod =
        selectedPeriod === "semua" ? true : tx.periodId === selectedPeriod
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

  const handleAddTransaction = (newTx: TiczyTransaction) => {
    setTransactions((prev) => [newTx, ...prev])
    void dbInsertTransaction(newTx).catch((err) =>
      console.error("SQLite insert error:", err)
    )
  }

  const handleUpdateTransaction = (updatedTx: TiczyTransaction) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === updatedTx.id ? updatedTx : tx))
    )
    setEditingTransaction(null)
    void dbUpdateTransaction(updatedTx).catch((err) =>
      console.error("SQLite update error:", err)
    )
  }

  const handleDeleteTransaction = (targetTx: TiczyTransaction) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== targetTx.id))
    void dbSoftDeleteTransactions([targetTx.id]).catch((err) =>
      console.error("SQLite delete error:", err)
    )
    toast.success(`Transaksi "${targetTx.title}" dihapus.`, {
      action: {
        label: "Urungkan",
        onClick: () => {
          setTransactions((prev) => [targetTx, ...prev])
          void dbRestoreTransactions([targetTx.id]).catch((err) =>
            console.error("SQLite restore error:", err)
          )
        },
      },
    })
  }

  const handleDeleteMany = (ids: string[]) => {
    const idSet = new Set(ids)
    const removed = transactions.filter((tx) => idSet.has(tx.id))
    setTransactions((prev) => prev.filter((tx) => !idSet.has(tx.id)))
    void dbSoftDeleteTransactions(ids).catch((err) =>
      console.error("SQLite bulk delete error:", err)
    )
    toast.success(`${removed.length} transaksi berhasil dihapus.`, {
      action: {
        label: "Urungkan",
        onClick: () => {
          setTransactions((prev) => [...removed, ...prev])
          void dbRestoreTransactions(ids).catch((err) =>
            console.error("SQLite bulk restore error:", err)
          )
        },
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
    void dbUpdateCategoryForTitle(
      selectedAccount,
      targetTitle,
      newCategory
    ).catch((err) => console.error("SQLite category update error:", err))
    toast.success(
      `Kategori ${updatedCount} transaksi "${targetTitle}" diubah ke ${categoryLabel}.`
    )
  }

  const handleExportJson = async () => {
    const payload = serializeBackupTransactions(transactions)
    const jsonText = JSON.stringify(payload, null, 2)
    const defaultName = `Backup_Keuangan_${Date.now()}.json`

    try {
      const isTauri =
        typeof window !== "undefined" && "__TAURI_INTERNALS__" in window

      if (isTauri) {
        const filePath = await save({
          title: "Simpan Backup JSON",
          defaultPath: defaultName,
          filters: [{ name: "JSON", extensions: ["json"] }],
        })
        if (!filePath) return
        await invoke("save_export_file", {
          path: filePath,
          content: jsonText,
        })
        toast.success(`${payload.length} transaksi berhasil diekspor ke JSON.`)
        return
      }

      const savePicker = (
        window as Window & {
          showSaveFilePicker?: (options?: {
            suggestedName?: string
            types?: {
              description?: string
              accept: Record<string, string[]>
            }[]
          }) => Promise<{
            createWritable: () => Promise<{
              write: (data: string) => Promise<void>
              close: () => Promise<void>
            }>
          }>
        }
      ).showSaveFilePicker

      if (typeof savePicker === "function") {
        const handle = await savePicker({
          suggestedName: defaultName,
          types: [
            {
              description: "JSON File",
              accept: { "application/json": [".json"] },
            },
          ],
        })
        const writable = await handle.createWritable()
        await writable.write(jsonText)
        await writable.close()
        toast.success(`${payload.length} transaksi berhasil diekspor ke JSON.`)
        return
      }

      const blob = new Blob([jsonText], { type: "application/json" })
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = defaultName
      link.click()
      URL.revokeObjectURL(url)
      toast.success(`${payload.length} transaksi berhasil diekspor ke JSON.`)
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return
      }
      console.error("Export JSON error:", err)
      toast.error("Gagal mengekspor file JSON.")
    }
  }

  const handleImportJson = async (file: File): Promise<ImportSummary | null> => {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      if (!Array.isArray(parsed)) {
        toast.error("Format JSON tidak valid (harus berupa array transaksi).")
        return null
      }
      const bookIds = new Set(books.map((b) => b.id))
      const imported = parseBackupTransactions(
        parsed as BackupTransactionItem[],
        bookIds
      )
      const existingIds = new Set(transactions.map((t) => t.id))
      const updatedCount = imported.filter((t) => existingIds.has(t.id)).length
      const addedCount = imported.length - updatedCount

      let incomeCount = 0
      let expenseCount = 0
      let totalIncome = 0
      let totalExpense = 0
      const bookCountMap = new Map<string, number>()

      for (const tx of imported) {
        if (tx.type === "income") {
          incomeCount += 1
          totalIncome += tx.amount
        } else {
          expenseCount += 1
          totalExpense += tx.amount
        }
        bookCountMap.set(tx.accountId, (bookCountMap.get(tx.accountId) ?? 0) + 1)
      }

      const bookBreakdown = Array.from(bookCountMap.entries()).map(
        ([bookId, count]) => ({
          bookName: books.find((b) => b.id === bookId)?.label ?? "Pribadi",
          count,
        })
      )

      setTransactions((prev) => {
        const mergedMap = new Map<string, TiczyTransaction>()
        for (const tx of prev) {
          mergedMap.set(tx.id, tx)
        }
        for (const tx of imported) {
          mergedMap.set(tx.id, tx)
        }
        return Array.from(mergedMap.values()).sort((a, b) =>
          b.dateIso.localeCompare(a.dateIso)
        )
      })
      await dbUpsertTransactions(imported)
      toast.success(
        `Import selesai: ${addedCount} baru ditambahkan, ${updatedCount} diperbarui.`
      )

      return {
        fileName: file.name,
        totalImported: imported.length,
        addedCount,
        updatedCount,
        incomeCount,
        expenseCount,
        totalIncome,
        totalExpense,
        bookBreakdown,
        importedAt: new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      }
    } catch {
      toast.error("Gagal membaca file JSON.")
      return null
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

  const handleAddBook = (bookInput: Omit<AccountBook, "id">) => {
    const id = generateBookUuid()
    const newBook: AccountBook = {
      id,
      label: bookInput.label,
      description: bookInput.description,
      color: bookInput.color,
      icon: bookInput.icon,
    }
    setBooks((prev) => [...prev, newBook])
    void dbAddBook(newBook).catch((err) =>
      console.error("SQLite add book error:", err)
    )
    toast.success(`Buku "${newBook.label}" berhasil ditambahkan.`)
  }

  const handleUpdateBook = (updatedBook: AccountBook) => {
    setBooks((prev) =>
      prev.map((b) => (b.id === updatedBook.id ? updatedBook : b))
    )
    void dbUpdateBook(updatedBook).catch((err) =>
      console.error("SQLite update book error:", err)
    )
    toast.success(`Buku "${updatedBook.label}" berhasil diperbarui.`)
  }

  const handleDeleteBook = (id: AccountId) => {
    const target = books.find((b) => b.id === id)
    if (books.length <= 1 || target?.isDefault || id === DEFAULT_BOOK_ID) {
      toast.error("Buku default tidak dapat dihapus.")
      return
    }
    const remaining = books.filter((b) => b.id !== id)
    setBooks(remaining)
    if (selectedAccount === id) {
      setSelectedAccount(remaining[0].id)
    }
    void dbDeleteBook(id).catch((err) =>
      console.error("SQLite delete book error:", err)
    )
    toast.success(
      `Buku "${target ? target.label : id}" dihapus.`
    )
  }

  const handleClearBook = (id: AccountId) => {
    const target = books.find((b) => b.id === id)
    const clearedCount = transactions.filter((t) => t.accountId === id).length
    setTransactions((prev) => prev.filter((t) => t.accountId !== id))
    void dbClearBookTransactions(id).catch((err) =>
      console.error("SQLite clear book error:", err)
    )
    toast.success(
      `Buku "${target ? target.label : id}" dikosongkan (${clearedCount} transaksi dihapus).`
    )
  }

  const handleSelectTab = (tab: TiczyTab) => {
    setActiveTab(tab)
    setDetailTitle(null)
    setSelectedCategoryDetail(null)
    setSettingsOpen(false)
    setBooksOpen(false)
    setImportExportOpen(false)
    setSyncOpen(false)
  }

  const handleCompleteOnboarding = () => {
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, "1")
    } catch {
      // ignore storage errors
    }
    setOnboardingDone(true)
  }

  const handleLoginSuccess = (user: AuthUser) => {
    try {
      localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(user))
    } catch {
      // ignore storage errors
    }
    setAuthUser(user)
  }

  const handleLogout = () => {
    try {
      localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
    } catch {
      // ignore storage errors
    }
    setAuthUser(null)
    setActiveTab("beranda")
    setDetailTitle(null)
    setSelectedCategoryDetail(null)
    setSettingsOpen(false)
    setBooksOpen(false)
    setImportExportOpen(false)
    setSyncOpen(false)
    toast.info("Berhasil keluar dari sesi.")
  }

  if (!onboardingDone) {
    return (
      <TooltipProvider>
        <OnboardingView onComplete={handleCompleteOnboarding} />
        <Toaster position="top-center" />
      </TooltipProvider>
    )
  }

  if (!authUser) {
    return (
      <TooltipProvider>
        <AuthView
          onLoginSuccess={handleLoginSuccess}
          onReplayOnboarding={() => setOnboardingDone(false)}
        />
        <Toaster position="top-center" />
      </TooltipProvider>
    )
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
          onOpenSettings={() => {
            setDetailTitle(null)
            setBooksOpen(false)
            setImportExportOpen(false)
            setSyncOpen(false)
            setSettingsOpen(true)
          }}
          onOpenManageBooks={() => {
            setDetailTitle(null)
            setSettingsOpen(false)
            setImportExportOpen(false)
            setSyncOpen(false)
            setBooksOpen(true)
          }}
          onOpenImportExport={() => {
            setDetailTitle(null)
            setSettingsOpen(false)
            setBooksOpen(false)
            setSyncOpen(false)
            setImportExportOpen(true)
          }}
          onOpenSupabaseSync={() => {
            setDetailTitle(null)
            setSettingsOpen(false)
            setBooksOpen(false)
            setImportExportOpen(false)
            setSyncOpen(true)
          }}
          onOpenShare={() => setShareComingSoonOpen(true)}
          onAddTransaction={openAddDrawer}
          books={books}
          selectedAccount={selectedAccount}
          onSelectAccount={setSelectedAccount}
          authUser={authUser}
          onLogout={handleLogout}
        />
        <SidebarInset>
          <SiteHeader
            authUser={authUser}
            onLogout={handleLogout}
            onOpenProfile={() => handleSelectTab("profil")}
          />

          <div className="flex flex-1 flex-col pb-20 md:pb-6">
            <div className="mx-auto w-full max-w-6xl px-4 py-4 lg:px-6">
              {syncOpen ? (
                <SupabaseSyncView
                  books={books}
                  transactions={transactions}
                  authUser={authUser}
                  onLoginClick={handleLogout}
                  onBack={() => setSyncOpen(false)}
                />
              ) : importExportOpen ? (
                <ImportExportView
                  books={books}
                  transactions={transactions}
                  onExportJson={handleExportJson}
                  onImportJson={handleImportJson}
                  onBack={() => setImportExportOpen(false)}
                />
              ) : booksOpen ? (
                <ManageBooksView
                  books={books}
                  selectedAccount={selectedAccount}
                  transactions={transactions}
                  onSelectAccount={setSelectedAccount}
                  onAddBook={handleAddBook}
                  onUpdateBook={handleUpdateBook}
                  onDeleteBook={handleDeleteBook}
                  onClearBook={handleClearBook}
                  onBack={() => setBooksOpen(false)}
                />
              ) : settingsOpen ? (
                <SettingsView onBack={() => setSettingsOpen(false)} />
              ) : detailTitle ? (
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
              ) : selectedCategoryDetail ? (
                <CategoryDetailView
                  category={selectedCategoryDetail}
                  transactions={transactions.filter(
                    (tx) => tx.accountId === selectedAccount
                  )}
                  monthPeriods={monthPeriods}
                  selectedPeriod={selectedPeriod}
                  onSelectPeriod={setSelectedPeriod}
                  onBack={() => setSelectedCategoryDetail(null)}
                  onSelectTitle={setDetailTitle}
                  onEdit={openEditDrawer}
                  onDelete={handleDeleteTransaction}
                />
              ) : activeTab === "beranda" ? (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                  {/* Left Column: Balance + Cashflow Chart (sticky on desktop) */}
                  <div className="flex flex-col gap-4 lg:sticky lg:top-4 lg:col-span-5">
                    <BalanceHeroCard
                      books={books}
                      selectedAccount={selectedAccount}
                      onSelectAccount={setSelectedAccount}
                      onOpenManageBooks={() => {
                        setDetailTitle(null)
                        setSettingsOpen(false)
                        setBooksOpen(true)
                      }}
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
                      monthPeriods={monthPeriods}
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
              ) : activeTab === "kategori" ? (
                <CategoryView
                  transactions={transactions.filter(
                    (tx) => tx.accountId === selectedAccount
                  )}
                  selectedAccount={selectedAccount}
                  onSelectCategory={(category) =>
                    setSelectedCategoryDetail(category)
                  }
                />
              ) : activeTab === "insight" ? (
                <FinancialRecapView
                  allTransactions={transactions}
                  periodTransactions={periodTransactions}
                  monthPeriods={monthPeriods}
                  selectedAccount={selectedAccount}
                  selectedPeriod={selectedPeriod}
                  onSelectPeriod={setSelectedPeriod}
                />
              ) : (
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

      {/* Floating Action Button (+) on mobile main tabs only */}
      {!detailTitle &&
        !selectedCategoryDetail &&
        !settingsOpen &&
        !booksOpen &&
        !importExportOpen &&
        !syncOpen &&
        activeTab !== "profil" && (
          <Button
            type="button"
            size="icon"
            onClick={openAddDrawer}
            aria-label="Tambah Transaksi"
            className="fixed right-5 bottom-20 z-40 size-13 rounded-full border-2 border-foreground/15 bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 md:hidden"
          >
            <IconPlus className="size-5" />
          </Button>
        )}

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

      <ResponsiveDialog
        open={shareComingSoonOpen}
        onOpenChange={setShareComingSoonOpen}
        headerCentered
        title={
          <span className="inline-flex items-center justify-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary/15 text-primary">
              <IconShare className="size-4" />
            </span>
            <span>Bagikan Keuangan</span>
          </span>
        }
        description="Segera Hadir (Coming Soon)"
        footer={
          <Button
            type="button"
            onClick={() => setShareComingSoonOpen(false)}
            className="h-10 w-full rounded-full font-semibold"
          >
            Mengerti
          </Button>
        }
      >
        <div className="rounded-2xl border border-border/80 bg-muted/40 p-4 text-center text-sm leading-relaxed text-muted-foreground">
          Fitur <strong className="text-foreground">Bagikan Keuangan</strong>{" "}
          sedang dalam tahap pengembangan dan akan segera hadir untuk membantu
          Anda membagikan ringkasan atau kolaborasi buku keuangan.
        </div>
      </ResponsiveDialog>

      <Toaster />
    </TooltipProvider>
  )
}

export default App
