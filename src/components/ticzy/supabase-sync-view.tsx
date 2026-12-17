import * as React from "react"
import {
  IconArrowLeft,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconCloud,
  IconCloudOff,
  IconLogin,
  IconRefresh,
} from "@tabler/icons-react"
import { toast } from "sonner"

import type { AuthUser } from "@/components/ticzy/auth-view"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  formatRupiah,
  type AccountBook,
  type TiczyTransaction,
} from "@/data/ticzy-data"
import { isSupabaseConfigured } from "@/lib/supabase"
import {
  inspectCloudAccountStatus,
  syncDelta,
} from "@/lib/supabase-sync"

interface SupabaseSyncViewProps {
  books: AccountBook[]
  transactions: TiczyTransaction[]
  authUser: AuthUser | null
  onSyncComplete?: (
    books: AccountBook[],
    transactions: TiczyTransaction[]
  ) => void
  onLoginClick?: () => void
  onBack: () => void
}

const PAGE_SIZE = 10

export function SupabaseSyncView({
  books,
  transactions,
  authUser,
  onSyncComplete,
  onLoginClick,
  onBack,
}: SupabaseSyncViewProps) {
  const [checking, setChecking] = React.useState(false)
  const [lastCheckedAt, setLastCheckedAt] = React.useState<string | null>(null)
  const [page, setPage] = React.useState(1)

  const unsyncedItems = React.useMemo(
    () => transactions.filter((t) => !t.synced),
    [transactions]
  )
  const unsyncedCount = unsyncedItems.length
  const syncedCount = transactions.length - unsyncedCount
  const totalPages = Math.max(1, Math.ceil(unsyncedItems.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedUnsyncedItems = React.useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return unsyncedItems.slice(start, start + PAGE_SIZE)
  }, [unsyncedItems, currentPage])

  const bookNameMap = React.useMemo(() => {
    const map = new Map<string, string>()
    for (const b of books) {
      map.set(b.id, b.label)
    }
    return map
  }, [books])

  const isGuest = authUser?.isGuest ?? true

  const formatNow = () =>
    new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })

  const handleCheckStatus = async () => {
    setChecking(true)
    try {
      if (isGuest || !authUser) {
        setLastCheckedAt(formatNow())
        toast.info(
          "Saat ini Anda menggunakan Mode Tamu. Data tersimpan aman di perangkat ini."
        )
        return
      }
      if (!isSupabaseConfigured()) {
        toast.error("Konfigurasi Supabase belum tersedia.")
        return
      }
      const status = await inspectCloudAccountStatus(authUser.id)
      setLastCheckedAt(formatNow())
      toast.success(
        `Cloud: ${status.cloudBookCount} buku & ${status.cloudTransactionCount} transaksi • Lokal: ${books.length} buku & ${transactions.length} transaksi.`
      )
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal memeriksa status cloud."
      toast.error(msg)
    } finally {
      setChecking(false)
    }
  }

  const handleSyncNow = async () => {
    if (isGuest || !authUser) {
      toast.info(
        "Masuk dengan akun terlebih dahulu untuk mengaktifkan sinkronisasi cloud."
      )
      return
    }
    if (!isSupabaseConfigured()) {
      toast.error("Konfigurasi Supabase belum tersedia.")
      return
    }
    setChecking(true)
    try {
      const result = await syncDelta({
        userId: authUser.id,
        localBooks: books,
        localTransactions: transactions,
      })
      onSyncComplete?.(result.books, result.transactions)
      setLastCheckedAt(formatNow())
      toast.success(
        `${result.isDelta ? "Sinkronisasi cepat" : "Sinkronisasi penuh"} selesai: ${result.pushedTxCount} dikirim, ${result.pulledTxCount} diperbarui.`
      )
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Sinkronisasi gagal dijalankan."
      toast.error(msg)
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between rounded-2xl bg-primary px-3 py-2.5 text-primary-foreground shadow-sm">
        <Button
          type="button"
          size="icon"
          variant="secondary"
          onClick={onBack}
          aria-label="Kembali"
          className="size-8 rounded-full bg-white text-primary shadow-xs hover:bg-white/90 hover:text-primary"
        >
          <IconArrowLeft className="size-4" />
        </Button>

        <h2 className="text-xs font-bold tracking-[0.18em] uppercase">
          SINKRONISASI DATA
        </h2>

        <div className="size-8" />
      </div>

      {/* Minimalist Status Card */}
      <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex size-10 shrink-0 items-center justify-center rounded-full ${
                  isGuest
                    ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {isGuest ? (
                  <IconCloudOff className="size-5" />
                ) : (
                  <IconCloud className="size-5" />
                )}
              </div>
              <div className="min-w-0">
                <span className="block truncate text-sm font-bold text-foreground">
                  {isGuest ? "Mode Tamu" : authUser?.name}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {isGuest ? "Lokal" : authUser?.email}
                </span>
              </div>
            </div>

            <Badge
              variant="secondary"
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                isGuest
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {isGuest ? "Lokal" : "Aktif"}
            </Badge>
          </div>

          {/* Simple Summary */}
          <div className="grid w-full grid-cols-3 gap-2">
            <div className="rounded-xl border border-border/70 bg-muted/30 px-2.5 py-2 text-center">
              <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Buku
              </span>
              <span className="mt-0.5 block text-base font-bold tabular-nums text-foreground">
                {books.length}
              </span>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/30 px-2.5 py-2 text-center">
              <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Tersinkron
              </span>
              <span className="mt-0.5 block text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {syncedCount}
              </span>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/30 px-2.5 py-2 text-center">
              <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Menunggu
              </span>
              <span className="mt-0.5 block text-base font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {unsyncedCount}
              </span>
            </div>
          </div>

          {lastCheckedAt && (
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <IconCheck className="size-3.5 text-primary" />
              <span>Dicek {lastCheckedAt}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex w-full gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={checking}
              onClick={handleCheckStatus}
              className="h-9 flex-1 rounded-full text-xs font-semibold"
            >
              <IconRefresh
                className={`size-3.5 ${checking ? "animate-spin" : ""}`}
              />
              <span>{checking ? "Memeriksa..." : "Cek Status"}</span>
            </Button>

            {isGuest && onLoginClick ? (
              <Button
                type="button"
                onClick={onLoginClick}
                className="h-9 flex-1 rounded-full text-xs font-semibold"
              >
                <IconLogin className="size-3.5" />
                <span>Masuk</span>
              </Button>
            ) : (
              <Button
                type="button"
                disabled={checking}
                onClick={handleSyncNow}
                className="h-9 flex-1 rounded-full text-xs font-semibold"
              >
                <IconCloud className="size-3.5" />
                <span>Sinkronkan</span>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Unsynced Items List */}
      <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardHeader className="flex flex-row items-center justify-between border-b px-4 py-3">
          <CardTitle className="text-xs font-bold tracking-[0.12em] uppercase">
            BELUM TERSINKRON
          </CardTitle>
          <Badge variant="secondary" className="rounded-full text-[11px]">
            {unsyncedCount} item
          </Badge>
        </CardHeader>

        {unsyncedItems.length === 0 ? (
          <CardContent className="flex items-center justify-center gap-2 py-5 text-center">
            <IconCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
            <span className="text-xs font-medium text-muted-foreground">
              Semua item tersinkron
            </span>
          </CardContent>
        ) : (
          <CardContent className="flex flex-col divide-y divide-border/60 p-0">
            {pagedUnsyncedItems.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-2.5"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-medium text-foreground">
                    {tx.title}
                  </span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {tx.dateLabel} •{" "}
                    {bookNameMap.get(tx.accountId) ?? "Pribadi"}
                  </span>
                </div>

                <span
                  className={`shrink-0 text-sm font-semibold tabular-nums ${
                    tx.type === "income"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {tx.type === "income" ? "+" : "-"}
                  {formatRupiah(tx.amount)}
                </span>
              </div>
            ))}

            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-2 px-4 py-2.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 rounded-full px-3 text-xs font-semibold"
                >
                  <IconChevronLeft className="size-3.5" />
                  <span>Sebelumnya</span>
                </Button>

                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  Halaman {currentPage} dari {totalPages}
                </span>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 rounded-full px-3 text-xs font-semibold"
                >
                  <span>Berikutnya</span>
                  <IconChevronRight className="size-3.5" />
                </Button>
              </div>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  )
}
