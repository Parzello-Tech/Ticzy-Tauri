import * as React from "react"
import { invoke } from "@tauri-apps/api/core"
import { save } from "@tauri-apps/plugin-dialog"
import { IconLoader2, IconPlus } from "@tabler/icons-react"
import { toast } from "sonner"

import { AppSidebar } from "@/components/app-sidebar"
import type { TiczyTab } from "@/components/nav-main"
import { SiteHeader } from "@/components/site-header"
import { AddTransactionDrawer } from "@/components/ticzy/add-transaction-drawer"
import { AuthView, type AuthUser } from "@/components/ticzy/auth-view"
import {
  isSupabaseConfigured,
  mapSupabaseUserToAuthUser,
  supabase,
} from "@/lib/supabase"
import {
  addPendingBookClear,
  addPendingBookDelete,
  addPendingTxDeletes,
  clearBookTransactionsInCloud,
  clearLastSyncedAt,
  clearPendingDeletes,
  fetchDeletedBooksFromCloud,
  fetchDeletedTransactionsFromCloud,
  getLastSyncedAt,
  hasMeaningfulGuestData,
  inspectCloudAccountStatus,
  permanentDeleteBooksInCloud,
  permanentDeleteTransactionsInCloud,
  pushSingleBookToCloud,
  pushSingleTransactionToCloud,
  removePendingBookClear,
  removePendingBookDelete,
  removePendingTxDeletes,
  restoreDeletedBooksInCloud,
  restoreDeletedTransactionsInCloud,
  softDeleteBookInCloud,
  softDeleteTransactionsInCloud,
  syncDelta,
  syncMergeGuestAndCloud,
  syncUseCloudOnly,
} from "@/lib/supabase-sync"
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
import { OnboardingView } from "@/components/ticzy/onboarding-view"
import { PeriodFilter } from "@/components/ticzy/period-filter"
import { ProfileView } from "@/components/ticzy/profile-view"
import { PullToRefresh } from "@/components/ticzy/pull-to-refresh"
import { useAutoSync } from "@/hooks/use-auto-sync"
import { ResponsiveDialog } from "@/components/ticzy/responsive-dialog"
import { SearchResultsView } from "@/components/ticzy/search-results-view"
import { SettingsView } from "@/components/ticzy/settings-view"
import { ShareFinanceView } from "@/components/ticzy/share-finance-view"
import { SupabaseSyncView } from "@/components/ticzy/supabase-sync-view"
import { TransactionDetailView } from "@/components/ticzy/transaction-detail-view"
import { TrashView } from "@/components/ticzy/trash-view"
import {
  TransactionHistory,
  type TypeFilter,
} from "@/components/ticzy/transaction-history"
import {
  dbAddBook,
  dbClearBookTransactions,
  dbDeleteBook,
  dbInsertTransaction,
  dbLoadDeletedBooks,
  dbLoadDeletedTransactions,
  dbMarkTransactionsSynced,
  dbPermanentDeleteBooks,
  dbPermanentDeleteTransactions,
  dbReplaceAllSyncedData,
  dbResetToGuestFresh,
  dbRestoreBooks,
  dbRestoreTransactions,
  dbSoftDeleteTransactions,
  dbUpdateBook,
  dbUpdateCategoryForTitle,
  dbUpdateTransaction,
  dbUpsertTransactions,
  loadAppData,
  saveDeletedBooksFallback,
  saveDeletedFallback,
  saveFallback,
} from "@/lib/db"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
  const [onboardingDone, setOnboardingDone] = React.useState<boolean>(
    readInitialOnboardingDone
  )
  const [authUser, setAuthUser] = React.useState<AuthUser | null>(
    readInitialAuthUser
  )
  const [authChecking, setAuthChecking] = React.useState<boolean>(() => {
    if (!isSupabaseConfigured()) return false
    const initial = readInitialAuthUser()
    return !initial?.isGuest
  })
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
    if (!isSupabaseConfigured()) return

    let active = true
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!active) return
        if (session?.user) {
          const mapped = mapSupabaseUserToAuthUser(session.user)
          try {
            localStorage.setItem(
              AUTH_SESSION_STORAGE_KEY,
              JSON.stringify(mapped)
            )
          } catch {
            // ignore storage errors
          }
          setAuthUser(mapped)
        } else {
          setAuthUser((prev) => {
            if (prev && !prev.isGuest) {
              try {
                localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
              } catch {
                // ignore storage errors
              }
              clearLastSyncedAt(prev.id)
              clearPendingDeletes(prev.id)
              setBooks(ACCOUNTS)
              setTransactions(INITIAL_TRANSACTIONS)
              setSelectedAccount(DEFAULT_BOOK_ID)
              void dbResetToGuestFresh().catch(() => {})
              return null
            }
            return prev
          })
        }
      })
      .catch(() => {
        // keep current local state on offline error
      })
      .finally(() => {
        if (active) setAuthChecking(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (session?.user) {
        const mapped = mapSupabaseUserToAuthUser(session.user)
        try {
          localStorage.setItem(
            AUTH_SESSION_STORAGE_KEY,
            JSON.stringify(mapped)
          )
        } catch {
          // ignore storage errors
        }
        setAuthUser(mapped)
      } else if (event === "SIGNED_OUT") {
        setAuthUser((prev) => {
          if (prev?.isGuest) return prev
          try {
            localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
          } catch {
            // ignore storage errors
          }
          if (prev?.id) {
            clearLastSyncedAt(prev.id)
            clearPendingDeletes(prev.id)
          }
          checkedSyncForUserRef.current = null
          setMergePrompt(null)
          setInitialSyncing(false)
          setBooks(ACCOUNTS)
          setTransactions(INITIAL_TRANSACTIONS)
          setSelectedAccount(DEFAULT_BOOK_ID)
          void dbResetToGuestFresh().catch(() => {})
          return null
        })
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  React.useEffect(() => {
    let active = true
    loadAppData()
      .then((data) => {
        if (!active) return
        setBooks(data.books)
        setTransactions(data.transactions)
        setSelectedAccount((prev) => {
          if (data.books.some((b) => b.id === prev)) return prev
          return (
            data.books.find((b) => b.isDefault)?.id ??
            data.books[0]?.id ??
            DEFAULT_BOOK_ID
          )
        })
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
  const [categoryPickerOpen, setCategoryPickerOpen] = React.useState(false)
  const [editingTransaction, setEditingTransaction] =
    React.useState<TiczyTransaction | null>(null)
  const [detailTitle, setDetailTitle] = React.useState<string | null>(null)
  const [selectedCategoryDetail, setSelectedCategoryDetail] =
    React.useState<CategoryKey | null>(null)
  const [searchPageQuery, setSearchPageQuery] = React.useState<string | null>(
    null
  )
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const [booksOpen, setBooksOpen] = React.useState(false)
  const [importExportOpen, setImportExportOpen] = React.useState(false)
  const [syncOpen, setSyncOpen] = React.useState(false)
  const [trashOpen, setTrashOpen] = React.useState(false)
  const [shareOpen, setShareOpen] = React.useState(false)
  const [deletedTransactions, setDeletedTransactions] = React.useState<
    TiczyTransaction[]
  >([])
  const [deletedBooks, setDeletedBooks] = React.useState<AccountBook[]>([])
  const [trashLoading, setTrashLoading] = React.useState(false)
  const [mergePrompt, setMergePrompt] = React.useState<{
    userId: string
    localBookCount: number
    localTxCount: number
    cloudBookCount: number
    cloudTxCount: number
  } | null>(null)
  const [mergeBusy, setMergeBusy] = React.useState(false)
  const [initialSyncing, setInitialSyncing] = React.useState(false)
  const checkedSyncForUserRef = React.useRef<string | null>(null)
  const lastBackPressRef = React.useRef(0)

  const applySyncedData = React.useCallback(
    (
      userId: string,
      nextBooks: AccountBook[],
      nextTransactions: TiczyTransaction[]
    ) => {
      setBooks(nextBooks)
      setTransactions(nextTransactions)
      setSelectedAccount((prev) => {
        if (nextBooks.some((b) => b.id === prev)) return prev
        return (
          nextBooks.find((b) => b.isDefault)?.id ??
          nextBooks[0]?.id ??
          DEFAULT_BOOK_ID
        )
      })
      void dbReplaceAllSyncedData(nextBooks, nextTransactions, userId).catch(
        (err) => console.error("SQLite replace synced data error:", err)
      )
    },
    []
  )

  React.useEffect(() => {
    if (!dbReady || !authUser || authUser.isGuest || !isSupabaseConfigured()) {
      return
    }
    if (checkedSyncForUserRef.current === authUser.id) return
    checkedSyncForUserRef.current = authUser.id

    let active = true
    const existingCursor = getLastSyncedAt(authUser.id)
    if (existingCursor && books.length > 0) {
      syncDelta({
        userId: authUser.id,
        localBooks: books,
        localTransactions: transactions,
      })
        .then((result) => {
          if (!active) return
          if (result.pushedTxCount > 0 || result.pulledTxCount > 0) {
            applySyncedData(authUser.id, result.books, result.transactions)
          }
        })
        .catch((err) => {
          console.warn("Delta sync gagal:", err)
        })
      return () => {
        active = false
      }
    }

    const hasGuestData = hasMeaningfulGuestData(books, transactions)
    const hasUnsynced = transactions.some((t) => !t.synced)

    setInitialSyncing(true)
    inspectCloudAccountStatus(authUser.id)
      .then(async (status) => {
        if (!active) return
        const isCloudEmpty =
          status.cloudBookCount === 0 && status.cloudTransactionCount === 0

        if (isCloudEmpty) {
          if (hasGuestData || hasUnsynced) {
            const result = await syncMergeGuestAndCloud({
              userId: authUser.id,
              localBooks: books,
              localTransactions: transactions,
            })
            if (!active) return
            applySyncedData(authUser.id, result.books, result.transactions)
            toast.success(
              `Data lokal (${result.pushedTxCount} transaksi) berhasil dipindahkan ke akun baru Anda.`
            )
          }
          return
        }

        if (hasGuestData || hasUnsynced) {
          setMergePrompt({
            userId: authUser.id,
            localBookCount: books.length,
            localTxCount: transactions.length,
            cloudBookCount: status.cloudBookCount,
            cloudTxCount: status.cloudTransactionCount,
          })
        } else {
          const result = await syncUseCloudOnly(authUser.id)
          if (!active) return
          applySyncedData(authUser.id, result.books, result.transactions)
        }
      })
      .catch((err) => {
        console.warn("Gagal memeriksa sinkronisasi cloud:", err)
      })
      .finally(() => {
        if (active) setInitialSyncing(false)
      })

    return () => {
      active = false
      setInitialSyncing(false)
    }
  }, [dbReady, authUser, books, transactions, applySyncedData])

  const handleAndroidBackRef = React.useRef<() => boolean>(() => false)
  handleAndroidBackRef.current = () => {
    if (!onboardingDone || !authUser) {
      const now = Date.now()
      if (now - lastBackPressRef.current < 2000) return false
      lastBackPressRef.current = now
      toast("Tekan sekali lagi untuk keluar aplikasi")
      return true
    }

    if (drawerOpen) {
      if (categoryPickerOpen) {
        setCategoryPickerOpen(false)
        return true
      }
      setDrawerOpen(false)
      setEditingTransaction(null)
      return true
    }
    if (shareOpen) {
      setShareOpen(false)
      return true
    }
    if (syncOpen) {
      setSyncOpen(false)
      return true
    }
    if (trashOpen) {
      setTrashOpen(false)
      return true
    }
    if (importExportOpen) {
      setImportExportOpen(false)
      return true
    }
    if (booksOpen) {
      setBooksOpen(false)
      return true
    }
    if (settingsOpen) {
      setSettingsOpen(false)
      return true
    }
    if (detailTitle) {
      setDetailTitle(null)
      return true
    }
    if (selectedCategoryDetail) {
      setSelectedCategoryDetail(null)
      return true
    }
    if (searchPageQuery !== null) {
      setSearchPageQuery(null)
      return true
    }
    if (activeTab !== "beranda") {
      setActiveTab("beranda")
      return true
    }

    const now = Date.now()
    if (now - lastBackPressRef.current < 2000) return false
    lastBackPressRef.current = now
    toast("Tekan sekali lagi untuk keluar aplikasi")
    return true
  }

  React.useEffect(() => {
    const win = window as Window & { __ticzyHandleBack?: () => boolean }
    win.__ticzyHandleBack = () => handleAndroidBackRef.current()
    return () => {
      delete win.__ticzyHandleBack
    }
  }, [])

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

  const markTransactionsSyncedLocal = React.useCallback((ids: string[]) => {
    if (ids.length === 0) return
    const idSet = new Set(ids)
    setTransactions((prev) =>
      prev.map((tx) => (idSet.has(tx.id) ? { ...tx, synced: true } : tx))
    )
    void dbMarkTransactionsSynced(ids).catch((err) =>
      console.error("SQLite mark synced error:", err)
    )
  }, [])

  const handleAddTransaction = (newTx: TiczyTransaction) => {
    setTransactions((prev) => [newTx, ...prev])
    void dbInsertTransaction(newTx).catch((err) =>
      console.error("SQLite insert error:", err)
    )
    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      void pushSingleTransactionToCloud(authUser.id, newTx).then((ok) => {
        if (ok) markTransactionsSyncedLocal([newTx.id])
      })
    }
  }

  const handleUpdateTransaction = (updatedTx: TiczyTransaction) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === updatedTx.id ? updatedTx : tx))
    )
    setEditingTransaction(null)
    void dbUpdateTransaction(updatedTx).catch((err) =>
      console.error("SQLite update error:", err)
    )
    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      void pushSingleTransactionToCloud(authUser.id, updatedTx).then((ok) => {
        if (ok) markTransactionsSyncedLocal([updatedTx.id])
      })
    }
  }

  const handleDeleteTransaction = (targetTx: TiczyTransaction) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== targetTx.id))
    setDeletedTransactions((prev) => {
      const next = [targetTx, ...prev.filter((t) => t.id !== targetTx.id)]
      saveDeletedFallback(next)
      return next
    })
    void dbSoftDeleteTransactions([targetTx.id]).catch((err) =>
      console.error("SQLite delete error:", err)
    )
    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      const uid = authUser.id
      addPendingTxDeletes(uid, [targetTx.id])
      void softDeleteTransactionsInCloud(uid, [targetTx.id]).then((ok) => {
        if (ok) removePendingTxDeletes(uid, [targetTx.id])
      })
    }
    toast.success(`Transaksi "${targetTx.title}" dihapus.`, {
      action: {
        label: "Urungkan",
        onClick: () => {
          setTransactions((prev) => [targetTx, ...prev])
          setDeletedTransactions((prev) => {
            const next = prev.filter((t) => t.id !== targetTx.id)
            saveDeletedFallback(next)
            return next
          })
          void dbRestoreTransactions([targetTx.id]).catch((err) =>
            console.error("SQLite restore error:", err)
          )
          if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
            const uid = authUser.id
            removePendingTxDeletes(uid, [targetTx.id])
            void pushSingleTransactionToCloud(uid, targetTx).then((ok) => {
              if (ok) markTransactionsSyncedLocal([targetTx.id])
            })
          }
        },
      },
    })
  }

  const handleDeleteMany = (ids: string[]) => {
    const idSet = new Set(ids)
    const removed = transactions.filter((tx) => idSet.has(tx.id))
    setTransactions((prev) => prev.filter((tx) => !idSet.has(tx.id)))
    setDeletedTransactions((prev) => {
      const next = [...removed, ...prev.filter((t) => !idSet.has(t.id))]
      saveDeletedFallback(next)
      return next
    })
    void dbSoftDeleteTransactions(ids).catch((err) =>
      console.error("SQLite bulk delete error:", err)
    )
    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      const uid = authUser.id
      addPendingTxDeletes(uid, ids)
      void softDeleteTransactionsInCloud(uid, ids).then((ok) => {
        if (ok) removePendingTxDeletes(uid, ids)
      })
    }
    toast.success(`${removed.length} transaksi berhasil dihapus.`, {
      action: {
        label: "Urungkan",
        onClick: () => {
          setTransactions((prev) => [...removed, ...prev])
          setDeletedTransactions((prev) => {
            const next = prev.filter((t) => !idSet.has(t.id))
            saveDeletedFallback(next)
            return next
          })
          void dbRestoreTransactions(ids).catch((err) =>
            console.error("SQLite bulk restore error:", err)
          )
          if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
            const uid = authUser.id
            removePendingTxDeletes(uid, ids)
            for (const item of removed) {
              void pushSingleTransactionToCloud(uid, item).then((ok) => {
                if (ok) markTransactionsSyncedLocal([item.id])
              })
            }
          }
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
          return { ...tx, category: newCategory, synced: false }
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
    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      void pushSingleBookToCloud(authUser.id, newBook)
    }
    toast.success(`Buku "${newBook.label}" berhasil ditambahkan.`)
  }

  const handleUpdateBook = (updatedBook: AccountBook) => {
    setBooks((prev) =>
      prev.map((b) => (b.id === updatedBook.id ? updatedBook : b))
    )
    void dbUpdateBook(updatedBook).catch((err) =>
      console.error("SQLite update book error:", err)
    )
    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      void pushSingleBookToCloud(authUser.id, updatedBook)
    }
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
    if (target) {
      setDeletedBooks((prev) => {
        const next = [target, ...prev.filter((b) => b.id !== target.id)]
        saveDeletedBooksFallback(next)
        return next
      })
    }
    if (selectedAccount === id) {
      setSelectedAccount(remaining[0].id)
    }
    void dbDeleteBook(id).catch((err) =>
      console.error("SQLite delete book error:", err)
    )
    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      const uid = authUser.id
      addPendingBookDelete(uid, id)
      void softDeleteBookInCloud(uid, id).then((ok) => {
        if (ok) removePendingBookDelete(uid, id)
      })
    }
    toast.success(
      `Buku "${target ? target.label : id}" dihapus.`
    )
  }

  const handleClearBook = (id: AccountId) => {
    const target = books.find((b) => b.id === id)
    const clearedIds = transactions
      .filter((t) => t.accountId === id)
      .map((t) => t.id)
    const clearedCount = clearedIds.length
    setTransactions((prev) => prev.filter((t) => t.accountId !== id))
    void dbClearBookTransactions(id).catch((err) =>
      console.error("SQLite clear book error:", err)
    )
    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      const uid = authUser.id
      addPendingBookClear(uid, id)
      void clearBookTransactionsInCloud(uid, id).then((ok) => {
        if (ok) removePendingBookClear(uid, id)
      })
    }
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
    setTrashOpen(false)
    setShareOpen(false)
  }

  const openTrashPage = async () => {
    setDetailTitle(null)
    setSelectedCategoryDetail(null)
    setSettingsOpen(false)
    setBooksOpen(false)
    setImportExportOpen(false)
    setSyncOpen(false)
    setShareOpen(false)
    setTrashOpen(true)
    setTrashLoading(true)

    try {
      const [localDeletedTx, localDeletedBooks] = await Promise.all([
        dbLoadDeletedTransactions(),
        dbLoadDeletedBooks(),
      ])
      const mergedTxMap = new Map<string, TiczyTransaction>()
      for (const tx of localDeletedTx) mergedTxMap.set(tx.id, tx)

      const mergedBookMap = new Map<string, AccountBook>()
      for (const b of localDeletedBooks) mergedBookMap.set(b.id, b)

      if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
        const [cloudDeletedTx, cloudDeletedBooks] = await Promise.all([
          fetchDeletedTransactionsFromCloud(authUser.id, books),
          fetchDeletedBooksFromCloud(authUser.id),
        ])
        for (const tx of cloudDeletedTx) {
          if (!mergedTxMap.has(tx.id)) mergedTxMap.set(tx.id, tx)
        }
        for (const b of cloudDeletedBooks) {
          if (!mergedBookMap.has(b.id)) mergedBookMap.set(b.id, b)
        }
      }

      const listTx = Array.from(mergedTxMap.values()).sort((a, b) =>
        b.dateIso.localeCompare(a.dateIso)
      )
      const listBooks = Array.from(mergedBookMap.values())
      setDeletedTransactions(listTx)
      setDeletedBooks(listBooks)
      saveDeletedFallback(listTx)
      saveDeletedBooksFallback(listBooks)
    } catch (err) {
      console.error("Gagal memuat sampah:", err)
    } finally {
      setTrashLoading(false)
    }
  }

  const handleRestoreFromTrash = (ids: string[]) => {
    const idSet = new Set(ids)
    const toRestore = deletedTransactions.filter((tx) => idSet.has(tx.id))
    if (toRestore.length === 0) return

    setDeletedTransactions((prev) => {
      const next = prev.filter((tx) => !idSet.has(tx.id))
      saveDeletedFallback(next)
      return next
    })
    setTransactions((prev) =>
      [...toRestore, ...prev.filter((tx) => !idSet.has(tx.id))].sort((a, b) =>
        b.dateIso.localeCompare(a.dateIso)
      )
    )
    void dbRestoreTransactions(ids).catch((err) =>
      console.error("SQLite restore trash error:", err)
    )

    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      const uid = authUser.id
      removePendingTxDeletes(uid, ids)
      void restoreDeletedTransactionsInCloud(uid, ids)
    }

    toast.success(`${toRestore.length} transaksi dipulihkan.`)
  }

  const handlePermanentDeleteFromTrash = (ids: string[]) => {
    const idSet = new Set(ids)
    setDeletedTransactions((prev) => {
      const next = prev.filter((tx) => !idSet.has(tx.id))
      saveDeletedFallback(next)
      return next
    })
    void dbPermanentDeleteTransactions(ids).catch((err) =>
      console.error("SQLite permanent delete error:", err)
    )

    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      const uid = authUser.id
      removePendingTxDeletes(uid, ids)
      void permanentDeleteTransactionsInCloud(uid, ids)
    }

    toast.success(`${ids.length} transaksi dihapus permanen.`)
  }

  const handleRestoreBooksFromTrash = (ids: string[]) => {
    const idSet = new Set(ids)
    const toRestore = deletedBooks.filter((b) => idSet.has(b.id))
    if (toRestore.length === 0) return

    setDeletedBooks((prev) => {
      const next = prev.filter((b) => !idSet.has(b.id))
      saveDeletedBooksFallback(next)
      return next
    })
    setBooks((prev) => [
      ...prev,
      ...toRestore.filter((b) => !prev.some((existing) => existing.id === b.id)),
    ])
    void dbRestoreBooks(ids).catch((err) =>
      console.error("SQLite restore books error:", err)
    )

    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      const uid = authUser.id
      for (const id of ids) removePendingBookDelete(uid, id)
      void restoreDeletedBooksInCloud(uid, ids)
    }

    toast.success(`${toRestore.length} buku dipulihkan.`)
  }

  const handlePermanentDeleteBooksFromTrash = (ids: string[]) => {
    const idSet = new Set(ids)
    setDeletedBooks((prev) => {
      const next = prev.filter((b) => !idSet.has(b.id))
      saveDeletedBooksFallback(next)
      return next
    })
    void dbPermanentDeleteBooks(ids).catch((err) =>
      console.error("SQLite permanent delete books error:", err)
    )

    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      const uid = authUser.id
      for (const id of ids) removePendingBookDelete(uid, id)
      void permanentDeleteBooksInCloud(uid, ids)
    }

    toast.success(`${ids.length} buku dihapus permanen.`)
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

  const handleUpdateProfileName = (newName: string) => {
    if (authUser && !authUser.isGuest && isSupabaseConfigured()) {
      void supabase.auth.updateUser({
        data: { full_name: newName },
      })
    }
    setAuthUser((prev) => {
      if (!prev) return prev
      const updated = { ...prev, name: newName }
      try {
        localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(updated))
      } catch {
        // ignore storage errors
      }
      return updated
    })
  }

  const handleLogout = async () => {
    const wasAuthenticatedAccount = Boolean(authUser && !authUser.isGuest)
    if (wasAuthenticatedAccount && isSupabaseConfigured()) {
      try {
        await supabase.auth.signOut()
      } catch {
        // ignore signOut network errors and still clear local session
      }
    }
    try {
      localStorage.removeItem(AUTH_SESSION_STORAGE_KEY)
    } catch {
      // ignore storage errors
    }
    if (wasAuthenticatedAccount && authUser) {
      clearLastSyncedAt(authUser.id)
      clearPendingDeletes(authUser.id)
      setBooks(ACCOUNTS)
      setTransactions(INITIAL_TRANSACTIONS)
      setSelectedAccount(DEFAULT_BOOK_ID)
      void dbResetToGuestFresh().catch((err) =>
        console.error("SQLite reset guest error:", err)
      )
    }
    setAuthUser(null)
    setActiveTab("beranda")
    setDetailTitle(null)
    setSelectedCategoryDetail(null)
    setSettingsOpen(false)
    setBooksOpen(false)
    setImportExportOpen(false)
    setSyncOpen(false)
    setTrashOpen(false)
    checkedSyncForUserRef.current = null
    setMergePrompt(null)
    toast.info("Berhasil keluar dari sesi.")
  }

  const handleConfirmMergeGuestAndCloud = async () => {
    if (!mergePrompt || mergeBusy) return
    setMergeBusy(true)
    try {
      const result = await syncMergeGuestAndCloud({
        userId: mergePrompt.userId,
        localBooks: books,
        localTransactions: transactions,
      })
      applySyncedData(mergePrompt.userId, result.books, result.transactions)
      setMergePrompt(null)
      toast.success(
        `Data berhasil digabungkan: ${result.pushedTxCount} dikirim, ${result.pulledTxCount} dimuat dari cloud.`
      )
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal menggabungkan data."
      toast.error(msg)
    } finally {
      setMergeBusy(false)
    }
  }

  const handleConfirmUseCloudOnly = async () => {
    if (!mergePrompt || mergeBusy) return
    setMergeBusy(true)
    try {
      const result = await syncUseCloudOnly(mergePrompt.userId)
      applySyncedData(mergePrompt.userId, result.books, result.transactions)
      setMergePrompt(null)
      toast.success(
        `Data cloud dimuat (${result.pulledTxCount} transaksi). Data lokal tamu digantikan.`
      )
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memuat data cloud."
      toast.error(msg)
    } finally {
      setMergeBusy(false)
    }
  }

  const isChildPage = Boolean(
    shareOpen ||
      syncOpen ||
      trashOpen ||
      importExportOpen ||
      booksOpen ||
      settingsOpen ||
      detailTitle ||
      selectedCategoryDetail ||
      searchPageQuery !== null
  )

  const {
    autoSyncEnabled,
    toggleAutoSync,
    syncing: autoSyncing,
    isOnline,
    isCloudUser,
    unsyncedCount,
    triggerManualSync,
  } = useAutoSync({
    dbReady,
    authUser,
    books,
    transactions,
    activeTab,
    isChildPage,
    onSyncApplied: applySyncedData,
  })

  if (authChecking) {
    return (
      <TooltipProvider>
        <div className="flex min-h-svh w-full flex-col items-center justify-center gap-3 bg-background px-4 text-center">
          <img
            src="/ticzy-logo.png"
            alt="Logo Ticzy: Money Tracker"
            className="size-14 animate-pulse rounded-2xl shadow-sm"
          />
          <p className="text-xs font-medium text-muted-foreground">
            Memeriksa sesi login...
          </p>
        </div>
        <Toaster position="top-center" />
      </TooltipProvider>
    )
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
            setShareOpen(false)
            setSettingsOpen(true)
          }}
          onOpenManageBooks={() => {
            setDetailTitle(null)
            setSettingsOpen(false)
            setImportExportOpen(false)
            setSyncOpen(false)
            setShareOpen(false)
            setBooksOpen(true)
          }}
          onOpenImportExport={() => {
            setDetailTitle(null)
            setSettingsOpen(false)
            setBooksOpen(false)
            setSyncOpen(false)
            setShareOpen(false)
            setImportExportOpen(true)
          }}
          onOpenSupabaseSync={() => {
            setDetailTitle(null)
            setSettingsOpen(false)
            setBooksOpen(false)
            setImportExportOpen(false)
            setTrashOpen(false)
            setShareOpen(false)
            setSyncOpen(true)
          }}
          onOpenTrash={() => {
            void openTrashPage()
          }}
          onOpenShare={() => {
            setDetailTitle(null)
            setSettingsOpen(false)
            setBooksOpen(false)
            setImportExportOpen(false)
            setSyncOpen(false)
            setShareOpen(true)
          }}
          onAddTransaction={openAddDrawer}
          books={books}
          selectedAccount={selectedAccount}
          onSelectAccount={setSelectedAccount}
          authUser={authUser}
          onLogout={handleLogout}
        />
        <SidebarInset>
          {!isChildPage && (
            <SiteHeader
              authUser={authUser}
              onLogout={handleLogout}
              onOpenProfile={() => handleSelectTab("profil")}
              syncing={autoSyncing}
              isCloudUser={isCloudUser}
              isOnline={isOnline}
              autoSyncEnabled={autoSyncEnabled}
              unsyncedCount={unsyncedCount}
              onManualSync={() => void triggerManualSync()}
              onToggleAutoSync={() => toggleAutoSync()}
            />
          )}

          <div
            className={`flex flex-1 flex-col ${
              isChildPage ? "pb-6" : "pb-20 md:pb-6"
            }`}
          >
            <div className="mx-auto w-full max-w-6xl px-4 py-4 lg:px-6">
              {shareOpen ? (
                <ShareFinanceView
                  books={books}
                  selectedAccount={selectedAccount}
                  transactions={transactions}
                  monthPeriods={monthPeriods}
                  selectedPeriod={selectedPeriod}
                  onBack={() => setShareOpen(false)}
                />
              ) : trashOpen ? (
                <TrashView
                  items={deletedTransactions}
                  deletedBooks={deletedBooks}
                  books={books}
                  loading={trashLoading}
                  onRestore={handleRestoreFromTrash}
                  onPermanentDelete={handlePermanentDeleteFromTrash}
                  onRestoreBooks={handleRestoreBooksFromTrash}
                  onPermanentDeleteBooks={handlePermanentDeleteBooksFromTrash}
                  onBack={() => setTrashOpen(false)}
                />
              ) : syncOpen ? (
                <SupabaseSyncView
                  books={books}
                  transactions={transactions}
                  authUser={authUser}
                  onSyncComplete={(nextBooks, nextTx) =>
                    applySyncedData(authUser.id, nextBooks, nextTx)
                  }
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
              ) : searchPageQuery !== null ? (
                <SearchResultsView
                  initialQuery={searchPageQuery}
                  transactions={transactions.filter(
                    (tx) => tx.accountId === selectedAccount
                  )}
                  onBack={() => setSearchPageQuery(null)}
                  onSelectTitle={setDetailTitle}
                  onEdit={openEditDrawer}
                  onDelete={handleDeleteTransaction}
                />
              ) : activeTab === "beranda" ? (
                <PullToRefresh
                  onRefresh={triggerManualSync}
                  syncing={autoSyncing}
                >
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                    {/* Left Column: Balance + Embedded Cashflow (sticky on desktop) */}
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
                        onOpenShare={() => {
                          setDetailTitle(null)
                          setSettingsOpen(false)
                          setBooksOpen(false)
                          setImportExportOpen(false)
                          setSyncOpen(false)
                          setShareOpen(true)
                        }}
                        totalIncome={totalIncome}
                        totalExpense={totalExpense}
                        transactions={transactions}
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
                        onSearchSubmit={setSearchPageQuery}
                        onSelectTitle={setDetailTitle}
                        onEdit={openEditDrawer}
                        onDelete={handleDeleteTransaction}
                        onDeleteMany={handleDeleteMany}
                      />
                    </div>
                  </div>
                </PullToRefresh>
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
                <ProfileView
                  authUser={authUser}
                  books={books}
                  transactions={transactions}
                  onUpdateProfileName={handleUpdateProfileName}
                  onOpenManageBooks={() => setBooksOpen(true)}
                  onOpenSupabaseSync={() => setSyncOpen(true)}
                  onOpenImportExport={() => setImportExportOpen(true)}
                  onOpenSettings={() => setSettingsOpen(true)}
                  onLogout={handleLogout}
                />
              )}
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>

      {/* Floating Action Button (+) on mobile main tabs only */}
      {!isChildPage && activeTab !== "profil" && (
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

      {!isChildPage && (
        <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
      )}

      <AddTransactionDrawer
        open={drawerOpen}
        onOpenChange={(open) => {
          setDrawerOpen(open)
          if (!open) {
            setCategoryPickerOpen(false)
            setEditingTransaction(null)
          }
        }}
        defaultAccount={selectedAccount}
        editingTransaction={editingTransaction}
        categoryPickerOpen={categoryPickerOpen}
        onCategoryPickerOpenChange={setCategoryPickerOpen}
        onAdd={handleAddTransaction}
        onUpdate={handleUpdateTransaction}
      />

      <ResponsiveDialog
        open={Boolean(mergePrompt)}
        onOpenChange={(open) => {
          if (!open && !mergeBusy) setMergePrompt(null)
        }}
        headerCentered
        title="Data Lokal & Cloud Ditemukan"
        description="Pilih cara menyinkronkan data Mode Tamu dengan akun Anda"
      >
        {mergePrompt && (
          <div className="flex flex-col gap-3 pt-2">
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
              <p>
                <strong className="text-foreground">Data Lokal (Tamu):</strong>{" "}
                {mergePrompt.localBookCount} buku &amp;{" "}
                {mergePrompt.localTxCount} transaksi
              </p>
              <p className="mt-1">
                <strong className="text-foreground">Data Akun (Cloud):</strong>{" "}
                {mergePrompt.cloudBookCount} buku &amp;{" "}
                {mergePrompt.cloudTxCount} transaksi
              </p>
            </div>

            <Button
              type="button"
              disabled={mergeBusy}
              onClick={handleConfirmMergeGuestAndCloud}
              className="h-11 w-full rounded-full font-semibold"
            >
              {mergeBusy
                ? "Menyinkronkan..."
                : "Gabungkan Data (Direkomendasikan)"}
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={mergeBusy}
              onClick={handleConfirmUseCloudOnly}
              className="h-11 w-full rounded-full font-semibold"
            >
              Gunakan Data Cloud Saja
            </Button>

            <Button
              type="button"
              variant="ghost"
              disabled={mergeBusy}
              onClick={() => setMergePrompt(null)}
              className="h-10 w-full rounded-full text-xs font-semibold text-muted-foreground"
            >
              Nanti Saja
            </Button>
          </div>
        )}
      </ResponsiveDialog>

      <Dialog
        open={onboardingDone && Boolean(authUser) && initialSyncing && !mergePrompt}
        onOpenChange={() => {}}
      >
        <DialogContent
          showCloseButton={false}
          className="max-w-xs rounded-3xl p-6 text-center"
        >
          <div className="flex flex-col items-center gap-3">
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <IconLoader2 className="size-6 animate-spin" />
            </div>
            <DialogHeader className="items-center text-center sm:text-center">
              <DialogTitle className="text-base font-semibold">
                Memuat Data Akun
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed">
                Sedang mengambil buku dan riwayat transaksi Anda dari cloud...
              </DialogDescription>
            </DialogHeader>
          </div>
        </DialogContent>
      </Dialog>

      <Toaster position="top-center" />
    </TooltipProvider>
  )
}

export default App
