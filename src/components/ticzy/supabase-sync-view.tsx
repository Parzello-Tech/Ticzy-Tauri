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
  CATEGORY_LABELS,
  formatRupiah,
  type AccountBook,
  type TiczyTransaction,
} from "@/data/ticzy-data"
import { isSupabaseConfigured } from "@/lib/supabase"
import {
  inspectCloudAccountStatus,
  syncMergeGuestAndCloud,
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
      const result = await syncMergeGuestAndCloud({
        userId: authUser.id,
        localBooks: books,
        localTransactions: transactions,
      })
      onSyncComplete?.(result.books, result.transactions)
      setLastCheckedAt(formatNow())
      toast.success(
        `Sinkronisasi selesai: ${result.pushedTxCount} dikirim, ${result.pulledTxCount} dimuat dari cloud.`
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

      {/* Friendly Status Card */}
      <Card className="gap-0 overflow-hidden rounded-3xl border border-border/80 bg-card py-0 shadow-none">
        <CardContent className="flex flex-col items-center gap-4 p-6 text-center">
          <div
            className={`flex size-16 items-center justify-center rounded-full ${
              isGuest
                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {isGuest ? (
              <IconCloudOff className="size-8" />
            ) : (
              <IconCloud className="size-8" />
            )}
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <Badge
              variant="secondary"
              className={`rounded-full px-3 py-0.5 text-[11px] font-semibold ${
                isGuest
                  ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                  : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {isGuest ? "Mode Tamu • Lokal" : "Sinkronisasi Otomatis Aktif"}
            </Badge>

            <h3 className="mt-1 text-base font-bold text-foreground">
              {isGuest
                ? "Data Tersimpan di Perangkat Ini"
                : "Data Anda Terjaga & Siap Tersinkron"}
            </h3>

            <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
              {isGuest
                ? "Masuk atau daftar akun agar seluruh buku dan transaksi Anda tersinkronisasi otomatis ke cloud."
                : `Masuk sebagai ${authUser?.name} (${authUser?.email}). Sinkronisasi berjalan otomatis setelah Anda login.`}
            </p>
          </div>

          {/* Simple Summary */}
          <div className="grid w-full grid-cols-3 gap-2 pt-1">
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-3">
              <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Buku
              </span>
              <span className="mt-0.5 block text-lg font-bold tabular-nums text-foreground">
                {books.length}
              </span>
            </div>
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-3">
              <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Tersinkron
              </span>
              <span className="mt-0.5 block text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {syncedCount}
              </span>
            </div>
            <div className="rounded-2xl border border-border/70 bg-muted/30 p-3">
              <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                Menunggu
              </span>
              <span className="mt-0.5 block text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {unsyncedCount}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <IconCheck className="size-3.5 text-primary" />
            <span>
              Terakhir dicek:{" "}
              <strong className="font-medium text-foreground">
                {lastCheckedAt ?? "Otomatis saat login"}
              </strong>
            </span>
          </div>

          {/* Actions */}
          <div className="flex w-full flex-col gap-2 pt-1 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={checking}
              onClick={handleCheckStatus}
              className="h-10 flex-1 rounded-full font-semibold"
            >
              <IconRefresh
                className={`size-4 ${checking ? "animate-spin" : ""}`}
              />
              <span>{checking ? "Memeriksa..." : "Cek Status"}</span>
            </Button>

            {isGuest && onLoginClick ? (
              <Button
                type="button"
                onClick={onLoginClick}
                className="h-10 flex-1 rounded-full font-semibold"
              >
                <IconLogin className="size-4" />
                <span>Masuk / Daftar Akun</span>
              </Button>
            ) : (
              <Button
                type="button"
                disabled={checking}
                onClick={handleSyncNow}
                className="h-10 flex-1 rounded-full font-semibold"
              >
                <IconCloud className="size-4" />
                <span>Sinkronkan Sekarang</span>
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
          <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <IconCheck className="size-5" />
            </div>
            <p className="text-sm font-medium text-foreground">
              Semua item sudah tersinkron
            </p>
            <p className="text-xs text-muted-foreground">
              Tidak ada transaksi yang menunggu sinkronisasi saat ini.
            </p>
          </CardContent>
        ) : (
          <CardContent className="flex flex-col divide-y divide-border/60 p-0">
            {pagedUnsyncedItems.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold text-foreground">
                    {tx.title}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {tx.dateLabel} •{" "}
                    {bookNameMap.get(tx.accountId) ?? "Pribadi"} •{" "}
                    {CATEGORY_LABELS[tx.category] ?? tx.category}
                  </span>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-0.5">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      tx.type === "income"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {tx.type === "income" ? "+" : "-"}
                    {formatRupiah(tx.amount)}
                  </span>
                  <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                    Menunggu
                  </span>
                </div>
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
