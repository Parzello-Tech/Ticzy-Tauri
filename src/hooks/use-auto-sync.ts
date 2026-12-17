import * as React from "react"
import { toast } from "sonner"

import type { AuthUser } from "@/components/ticzy/auth-view"
import type { AccountBook, TiczyTransaction } from "@/data/ticzy-data"
import { isSupabaseConfigured } from "@/lib/supabase"
import {
  getLastSyncedAt,
  getPendingDeletes,
  syncDelta,
} from "@/lib/supabase-sync"

const AUTO_SYNC_STORAGE_KEY = "ticzy_auto_sync_enabled"
const AUTO_SYNC_COOLDOWN_MS = 2 * 60 * 1000 // 2 minutes between passive auto-syncs
const MANUAL_SYNC_COOLDOWN_MS = 10 * 1000 // 10 seconds cooldown for repeated pull-to-refresh
const VISIBLE_POLL_INTERVAL_MS = 5 * 60 * 1000 // 5 minutes while visible on Beranda
const UNSYNCED_DEBOUNCE_MS = 4 * 1000 // 4 seconds debounce for offline/unsynced changes

function readAutoSyncEnabled(): boolean {
  try {
    const val = localStorage.getItem(AUTO_SYNC_STORAGE_KEY)
    return val === null ? true : val === "1"
  } catch {
    return true
  }
}

interface UseAutoSyncOptions {
  dbReady: boolean
  authUser: AuthUser | null
  books: AccountBook[]
  transactions: TiczyTransaction[]
  activeTab: string
  isChildPage: boolean
  onSyncApplied: (
    userId: string,
    nextBooks: AccountBook[],
    nextTransactions: TiczyTransaction[]
  ) => void
}

export function useAutoSync({
  dbReady,
  authUser,
  books,
  transactions,
  activeTab,
  isChildPage,
  onSyncApplied,
}: UseAutoSyncOptions) {
  const [autoSyncEnabled, setAutoSyncEnabled] = React.useState<boolean>(
    readAutoSyncEnabled
  )
  const [syncing, setSyncing] = React.useState(false)
  const [isOnline, setIsOnline] = React.useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  )
  const [lastSyncedAt, setLastSyncedAtState] = React.useState<string | null>(
    () => (authUser && !authUser.isGuest ? getLastSyncedAt(authUser.id) : null)
  )

  const syncInFlightRef = React.useRef(false)
  const lastAttemptAtRef = React.useRef(0)

  const booksRef = React.useRef(books)
  const transactionsRef = React.useRef(transactions)
  const onSyncAppliedRef = React.useRef(onSyncApplied)
  booksRef.current = books
  transactionsRef.current = transactions
  onSyncAppliedRef.current = onSyncApplied

  const isCloudUser = Boolean(
    dbReady && authUser && !authUser.isGuest && isSupabaseConfigured()
  )

  const unsyncedCount = React.useMemo(() => {
    const txUnsynced = transactions.filter((t) => !t.synced).length
    if (!authUser || authUser.isGuest) return txUnsynced
    const pending = getPendingDeletes(authUser.id)
    return (
      txUnsynced +
      pending.txIds.length +
      pending.bookIds.length +
      pending.clearBookIds.length
    )
  }, [transactions, authUser])

  const toggleAutoSync = React.useCallback((next?: boolean) => {
    setAutoSyncEnabled((prev) => {
      const resolved = typeof next === "boolean" ? next : !prev
      try {
        localStorage.setItem(AUTO_SYNC_STORAGE_KEY, resolved ? "1" : "0")
      } catch {
        // ignore storage errors
      }
      toast.info(
        resolved
          ? "Auto-sinkronisasi diaktifkan (hemat kuota)."
          : "Auto-sinkronisasi dijeda. Gunakan tarik untuk sinkron manual."
      )
      return resolved
    })
  }, [])

  React.useEffect(() => {
    if (authUser && !authUser.isGuest) {
      setLastSyncedAtState(getLastSyncedAt(authUser.id))
    } else {
      setLastSyncedAtState(null)
    }
  }, [authUser])

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)
    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [])

  const runSync = React.useCallback(
    async (mode: "auto" | "manual") => {
      if (!authUser || authUser.isGuest || !isSupabaseConfigured() || !dbReady) {
        if (mode === "manual") {
          toast.info(
            "Mode Tamu: data tersimpan di perangkat. Masuk akun untuk sinkron cloud."
          )
        }
        return
      }

      if (!navigator.onLine) {
        if (mode === "manual") {
          toast.warning("Tidak ada koneksi internet. Data tetap aman di perangkat.")
        }
        return
      }

      // Do not bypass initial merge prompt before first sync cursor is established
      const cursor = getLastSyncedAt(authUser.id)
      if (!cursor && mode === "auto") {
        return
      }

      if (syncInFlightRef.current) return

      const now = Date.now()
      const elapsed = now - lastAttemptAtRef.current
      const pending = getPendingDeletes(authUser.id)
      const hasLocalPending =
        transactionsRef.current.some((t) => !t.synced) ||
        pending.txIds.length > 0 ||
        pending.bookIds.length > 0 ||
        pending.clearBookIds.length > 0

      if (mode === "auto" && !hasLocalPending && elapsed < AUTO_SYNC_COOLDOWN_MS) {
        return
      }

      if (
        mode === "manual" &&
        !hasLocalPending &&
        elapsed < MANUAL_SYNC_COOLDOWN_MS
      ) {
        toast.info("Data sudah terbaru.")
        return
      }

      syncInFlightRef.current = true
      lastAttemptAtRef.current = now
      setSyncing(true)

      try {
        const result = await syncDelta({
          userId: authUser.id,
          localBooks: booksRef.current,
          localTransactions: transactionsRef.current,
          // Skip extra 2 HEAD count queries during passive auto-sync to save usage
          skipCountCheck: mode === "auto",
        })

        const hasChanges =
          result.pushedTxCount > 0 ||
          result.pulledTxCount > 0 ||
          result.pushedBooksCount > 0 ||
          !result.isDelta

        if (hasChanges) {
          onSyncAppliedRef.current(authUser.id, result.books, result.transactions)
        }
        setLastSyncedAtState(getLastSyncedAt(authUser.id) ?? new Date().toISOString())

        if (mode === "manual") {
          if (result.pushedTxCount > 0 || result.pulledTxCount > 0) {
            toast.success(
              `Sinkron selesai: ${result.pushedTxCount} dikirim, ${result.pulledTxCount} diperbarui.`
            )
          } else {
            toast.success("Data sudah sinkron.")
          }
        }
      } catch (err) {
        if (mode === "manual") {
          const msg =
            err instanceof Error ? err.message : "Sinkronisasi gagal dijalankan."
          toast.error(msg)
        } else {
          console.warn("Auto-sync dilewati:", err)
        }
      } finally {
        syncInFlightRef.current = false
        setSyncing(false)
      }
    },
    [authUser, dbReady]
  )

  // Event-driven triggers: visibility / focus / online
  React.useEffect(() => {
    if (!isCloudUser || !autoSyncEnabled) return

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void runSync("auto")
      }
    }
    const onFocus = () => {
      void runSync("auto")
    }
    const onOnline = () => {
      void runSync("auto")
    }

    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("focus", onFocus)
    window.addEventListener("online", onOnline)

    return () => {
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("focus", onFocus)
      window.removeEventListener("online", onOnline)
    }
  }, [isCloudUser, autoSyncEnabled, runSync])

  // Gentle 5-minute interval only when visible on Beranda
  React.useEffect(() => {
    if (
      !isCloudUser ||
      !autoSyncEnabled ||
      activeTab !== "beranda" ||
      isChildPage
    ) {
      return
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void runSync("auto")
      }
    }, VISIBLE_POLL_INTERVAL_MS)

    return () => window.clearInterval(timer)
  }, [isCloudUser, autoSyncEnabled, activeTab, isChildPage, runSync])

  // Debounced auto-push when there are unsynced local changes while online
  React.useEffect(() => {
    if (!isCloudUser || !autoSyncEnabled || !isOnline || unsyncedCount === 0) {
      return
    }

    const timer = window.setTimeout(() => {
      void runSync("auto")
    }, UNSYNCED_DEBOUNCE_MS)

    return () => window.clearTimeout(timer)
  }, [isCloudUser, autoSyncEnabled, isOnline, unsyncedCount, runSync])

  const triggerManualSync = React.useCallback(() => {
    return runSync("manual")
  }, [runSync])

  return {
    autoSyncEnabled,
    toggleAutoSync,
    syncing,
    isOnline,
    isCloudUser,
    lastSyncedAt,
    unsyncedCount,
    triggerManualSync,
  }
}
