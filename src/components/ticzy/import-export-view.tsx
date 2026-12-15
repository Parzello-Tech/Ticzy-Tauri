import * as React from "react"
import {
  IconArrowLeft,
  IconDownload,
  IconFileCode,
  IconUpload,
} from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { AccountBook, TiczyTransaction } from "@/data/ticzy-data"

interface ImportExportViewProps {
  books: AccountBook[]
  transactions: TiczyTransaction[]
  onExportJson: () => void
  onImportJson: (file: File) => void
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
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) {
                onImportJson(file)
                e.target.value = ""
              }
            }}
          />

          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 w-full rounded-full font-semibold"
          >
            <IconDownload className="size-4" />
            <span>Pilih File JSON</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
