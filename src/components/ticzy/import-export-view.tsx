import * as React from "react"
import {
  IconArrowLeft,
  IconCheck,
  IconDownload,
  IconFileCode,
  IconUpload,
} from "@tabler/icons-react"

import { ResponsiveDialog } from "@/components/ticzy/responsive-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  formatRupiah,
  type AccountBook,
  type TiczyTransaction,
} from "@/data/ticzy-data"

export interface ImportSummary {
  fileName: string
  totalImported: number
  addedCount: number
  updatedCount: number
  incomeCount: number
  expenseCount: number
  totalIncome: number
  totalExpense: number
  bookBreakdown: { bookName: string; count: number }[]
  importedAt: string
}

interface ImportExportViewProps {
  books: AccountBook[]
  transactions: TiczyTransaction[]
  onExportJson: () => void
  onImportJson: (file: File) => Promise<ImportSummary | null>
  onBack: () => void
}

export function ImportExportView({
  books,
  transactions,
  onExportJson,
  onImportJson,
  onBack,
}: ImportExportViewProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [lastImport, setLastImport] = React.useState<ImportSummary | null>(null)
  const [isImporting, setIsImporting] = React.useState(false)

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
          IMPORT & EXPORT
        </h2>

        <div className="size-8" />
      </div>

      {/* Data Summary */}
      <Card className="gap-0 rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <IconFileCode className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-foreground">
                Cadangan Data Lokal (JSON)
              </span>
              <span className="text-xs text-muted-foreground">
                {books.length} buku • {transactions.length} transaksi tersimpan
              </span>
            </div>
          </div>
          <Badge variant="secondary" className="rounded-full text-[11px]">
            .JSON
          </Badge>
        </CardContent>
      </Card>

      {/* Export Section */}
      <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardHeader className="border-b px-4 py-3">
          <CardTitle className="text-xs font-bold tracking-[0.12em] uppercase">
            EXPORT DATA (BACKUP)
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 p-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Unduh seluruh riwayat transaksi dalam format JSON agar dapat
            disimpan sebagai cadangan atau dipindahkan ke perangkat lain.
          </p>
          <Button
            type="button"
            onClick={onExportJson}
            className="h-10 w-full rounded-full font-semibold"
          >
            <IconUpload className="size-4" />
            <span>Export ke File JSON</span>
          </Button>
        </CardContent>
      </Card>

      {/* Import Section */}
      <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardHeader className="border-b px-4 py-3">
          <CardTitle className="text-xs font-bold tracking-[0.12em] uppercase">
            IMPORT DATA (RESTORE)
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 p-4">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Pilih file JSON hasil export TICZY untuk memulihkan data transaksi.
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ""
              if (!file) return
              setIsImporting(true)
              try {
                const summary = await onImportJson(file)
                if (summary) {
                  setLastImport(summary)
                }
              } finally {
                setIsImporting(false)
              }
            }}
          />

          <Button
            type="button"
            variant="outline"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
            className="h-10 w-full rounded-full font-semibold"
          >
            <IconDownload className="size-4" />
            <span>{isImporting ? "Mengimpor..." : "Pilih File JSON"}</span>
          </Button>
        </CardContent>
      </Card>

      {/* Import Overview Modal */}
      <ResponsiveDialog
        open={Boolean(lastImport)}
        onOpenChange={(open) => {
          if (!open) setLastImport(null)
        }}
        headerCentered
        title={
          <span className="inline-flex items-center justify-center gap-2">
            <span className="flex size-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <IconCheck className="size-3.5" />
            </span>
            <span>Overview Hasil Import</span>
          </span>
        }
        description={
          lastImport
            ? `${lastImport.fileName} • ${lastImport.importedAt}`
            : undefined
        }
        footer={
          <Button
            type="button"
            onClick={() => setLastImport(null)}
            className="h-10 w-full rounded-full font-semibold"
          >
            Selesai
          </Button>
        }
      >
        {lastImport && (
          <div className="flex flex-col gap-3.5 py-2">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-border/70 bg-muted/30 p-2.5 text-center">
                <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Total File
                </span>
                <span className="mt-0.5 block text-base font-bold tabular-nums text-foreground">
                  {lastImport.totalImported}
                </span>
              </div>
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-center">
                <span className="block text-[10px] font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-300">
                  Baru
                </span>
                <span className="mt-0.5 block text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                  +{lastImport.addedCount}
                </span>
              </div>
              <div className="rounded-xl border border-sky-500/25 bg-sky-500/10 p-2.5 text-center">
                <span className="block text-[10px] font-semibold tracking-wider text-sky-700 uppercase dark:text-sky-300">
                  Diperbarui
                </span>
                <span className="mt-0.5 block text-base font-bold tabular-nums text-sky-700 dark:text-sky-300">
                  {lastImport.updatedCount}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2">
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Pemasukan ({lastImport.incomeCount})
                  </span>
                  <span className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                    +{formatRupiah(lastImport.totalIncome)}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-border/70 px-3 py-2">
                <div className="flex flex-col">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Pengeluaran ({lastImport.expenseCount})
                  </span>
                  <span className="text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">
                    -{formatRupiah(lastImport.totalExpense)}
                  </span>
                </div>
              </div>
            </div>

            {lastImport.bookBreakdown.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Distribusi buku:
                </span>
                {lastImport.bookBreakdown.map((item) => (
                  <Badge
                    key={item.bookName}
                    variant="secondary"
                    className="rounded-full text-[11px] font-medium"
                  >
                    {item.bookName}: {item.count}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}
      </ResponsiveDialog>
    </div>
  )
}
