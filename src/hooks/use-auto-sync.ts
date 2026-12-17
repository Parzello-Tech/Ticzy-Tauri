import * as React from "react"
import { toast } from "sonner"

import type { AuthUser } from "@/components/ticzy/auth-view"
import {
  ACCOUNTS,
  generateBookUuid,
  type AccountBook,
  type TiczyTransaction,
} from "@/data/ticzy-data"
import { isSupabaseConfigured, supabase } from "@/lib/supabase"
import {
  getLastSyncedAt,
  getPendingDeletes,
  mapCloudBookToAccountBook,
  mapCloudTxToTiczyTransaction,
  setLastSyncedAt,
  sortTransactionsDesc,
  syncDelta,
  type CloudBookSlim,
  type CloudTxSlim,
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
  const [isVisible, setIsVisible] = React.useState(() =>
    typeof document === "undefined"
      ? true
      : document.visibilityState === "visible"
  )
  const [realtimeConnected, setRealtimeConnected] = React.useState(false)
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
    const handleVisibility = () =>
      setIsVisible(document.visibilityState === "visible")
    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    document.addEventListener("visibilitychange", handleVisibility)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
      document.removeEventListener("visibilitychange", handleVisibility)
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

  // Gentle 5-minute interval only when visible on Beranda and Realtime is not connected
  React.useEffect(() => {
    if (
      !isCloudUser ||
      !autoSyncEnabled ||
      realtimeConnected ||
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
  }, [
    isCloudUser,
    autoSyncEnabled,
    realtimeConnected,
    activeTab,
    isChildPage,
    runSync,
  ])

  // Usage-efficient Supabase Realtime listener:
  // - Only subscribes when on Beranda, visible, online, logged in, and autoSyncEnabled
  // - Strictly filtered by user_id
  // - Applies payload directly to local state/SQLite with 0 extra REST queries
  React.useEffect(() => {
    if (
      !isCloudUser ||
      !autoSyncEnabled ||
      !isOnline ||
      !isVisible ||
      activeTab !== "beranda" ||
      isChildPage ||
      !authUser
    ) {
      setRealtimeConnected(false)
      return
    }

    const userId = authUser.id
    if (!getLastSyncedAt(userId)) {
      setRealtimeConnected(false)
      return
    }

    const channel = supabase
      .channel(`ticzy-beranda-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "transactions",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const currentBooks = booksRef.current
          const currentTxs = transactionsRef.current
          const pending = getPendingDeletes(userId)
          const blockedTxIds = new Set(pending.txIds)

          if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string } | null)?.id
            if (!oldId) return
            const existing = currentTxs.find((t) => t.id === oldId)
            if (!existing || !existing.synced) return
            const nextTxs = currentTxs.filter((t) => t.id !== oldId)
            transactionsRef.current = nextTxs
            onSyncAppliedRef.current(userId, currentBooks, nextTxs)
            return
          }

          const row = payload.new as CloudTxSlim | null
          if (!row?.id) return

          const existing = currentTxs.find((t) => t.id === row.id)
          if (row.is_deleted || blockedTxIds.has(row.id)) {
            if (existing && existing.synced) {
              const nextTxs = currentTxs.filter((t) => t.id !== row.id)
              transactionsRef.current = nextTxs
              onSyncAppliedRef.current(userId, currentBooks, nextTxs)
            }
            return
          }

          if (existing && !existing.synced) return

          const fallbackBookId =
            currentBooks.find((b) => b.isDefault)?.id ??
            currentBooks[0]?.id ??
            ACCOUNTS[0].id
          const validBookIds = new Set(currentBooks.map((b) => b.id))
          const mapped = mapCloudTxToTiczyTransaction(
            row,
            fallbackBookId,
            validBookIds
          )

          // Skip echo if identical to existing local transaction
          if (
            existing &&
            existing.synced &&
            existing.title === mapped.title &&
            existing.amount === mapped.amount &&
            existing.type === mapped.type &&
            existing.category === mapped.category &&
            existing.dateIso === mapped.dateIso &&
            existing.accountId === mapped.accountId
          ) {
            return
          }

          const nextTxs = sortTransactionsDesc(
            existing
              ? currentTxs.map((t) => (t.id === mapped.id ? mapped : t))
              : [mapped, ...currentTxs]
          )
          transactionsRef.current = nextTxs
          onSyncAppliedRef.current(userId, currentBooks, nextTxs)

          if (row.updated_at) {
            const prevCursor = getLastSyncedAt(userId) ?? ""
            if (row.updated_at > prevCursor) {
              setLastSyncedAt(userId, row.updated_at)
              setLastSyncedAtState(row.updated_at)
            }
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "books",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const currentBooks = booksRef.current
          const currentTxs = transactionsRef.current
          const pending = getPendingDeletes(userId)
          const blockedBookIds = new Set(pending.bookIds)

          if (payload.eventType === "DELETE") {
            const oldId = (payload.old as { id?: string } | null)?.id
            if (!oldId || !currentBooks.some((b) => b.id === oldId)) return
            const nextBooks = currentBooks.filter((b) => b.id !== oldId)
            if (nextBooks.length === 0) {
              nextBooks.push({
                ...ACCOUNTS[0],
                id: generateBookUuid(),
                isDefault: true,
              })
            }
            booksRef.current = nextBooks
            onSyncAppliedRef.current(userId, nextBooks, currentTxs)
            return
          }

          const row = payload.new as CloudBookSlim | null
          if (!row?.id) return

          const existing = currentBooks.find((b) => b.id === row.id)
          if (row.is_deleted || blockedBookIds.has(row.id)) {
            if (!existing) return
            const nextBooks = currentBooks.filter((b) => b.id !== row.id)
            if (nextBooks.length === 0) {
              nextBooks.push({
                ...ACCOUNTS[0],
                id: generateBookUuid(),
                isDefault: true,
              })
            }
            booksRef.current = nextBooks
            onSyncAppliedRef.current(userId, nextBooks, currentTxs)
            return
          }

          const mapped = mapCloudBookToAccountBook(row)
          if (
            existing &&
            existing.label === mapped.label &&
            (existing.description ?? "") === (mapped.description ?? "") &&
            (existing.color ?? "").toUpperCase() ===
              (mapped.color ?? "").toUpperCase() &&
            existing.icon === mapped.icon &&
            Boolean(existing.isDefault) === Boolean(mapped.isDefault)
          ) {
            return
          }

          const nextBooks = existing
            ? currentBooks.map((b) => (b.id === mapped.id ? mapped : b))
            : [...currentBooks, mapped]
          booksRef.current = nextBooks
          onSyncAppliedRef.current(userId, nextBooks, currentTxs)

          if (row.updated_at) {
            const prevCursor = getLastSyncedAt(userId) ?? ""
            if (row.updated_at > prevCursor) {
              setLastSyncedAt(userId, row.updated_at)
              setLastSyncedAtState(row.updated_at)
            }
          }
        }
      )
      .subscribe((status) => {
        setRealtimeConnected(status === "SUBSCRIBED")
      })

    return () => {
      setRealtimeConnected(false)
      void supabase.removeChannel(channel)
    }
  }, [
    isCloudUser,
    autoSyncEnabled,
    isOnline,
    isVisible,
    activeTab,
    isChildPage,
    authUser,
  ])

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
    realtimeConnected,
    lastSyncedAt,
    unsyncedCount,
    triggerManualSync,
  }
}
