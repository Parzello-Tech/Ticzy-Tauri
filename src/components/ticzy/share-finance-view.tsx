import * as React from "react"
import {
  IconArrowLeft,
  IconCalendar,
  IconCalendarEvent,
  IconCheck,
  IconChevronDown,
  IconClock,
  IconDownload,
  IconInfinity,
  IconLayersSubtract,
  IconPalette,
  IconShare,
} from "@tabler/icons-react"
import { invoke } from "@tauri-apps/api/core"
import { save } from "@tauri-apps/plugin-dialog"
import { toast } from "sonner"

import { BookIcon } from "@/components/ticzy/book-icon"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  CATEGORY_LABELS,
  TODAY_ISO,
  type AccountBook,
  type AccountId,
  type CategoryKey,
  type PeriodId,
  type TiczyTransaction,
} from "@/data/ticzy-data"
import {
  ACCENT_COLORS,
  getSavedAccentColor,
  type AccentColor,
} from "@/lib/accent-color"
import {
  renderShareReceiptCanvas,
  type ShareCardTheme,
  type ShareCategoryItem,
} from "@/lib/share-receipt-canvas"

type ShareRangeMode = "month" | "7d" | "30d" | "custom" | "all"

interface TiczyAndroidBridge {
  shareImageBase64?: (base64Data: string, fileName: string, title: string) => boolean
  saveImageBase64?: (base64Data: string, fileName: string) => boolean
}

interface ShareFinanceViewProps {
  books: AccountBook[]
  selectedAccount: AccountId
  transactions: TiczyTransaction[]
  monthPeriods: { id: PeriodId; label: string }[]
  selectedPeriod: PeriodId
  onBack: () => void
}

function shiftDaysIso(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split("-").map(Number)
  const date = new Date(y, (m || 1) - 1, (d || 1) + deltaDays)
  const yy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  const dd = String(date.getDate()).padStart(2, "0")
  return `${yy}-${mm}-${dd}`
}

function formatShortIndoDate(iso: string): string {
  if (!iso) return "-"
  const [y, m, d] = iso.split("-").map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function formatMonthYearIndo(iso: string): string {
  if (!iso) return "-"
  const [y, m] = iso.split("-").map(Number)
  const date = new Date(y, (m || 1) - 1, 1)
  return date.toLocaleDateString("id-ID", {
    month: "short",
    year: "numeric",
  })
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] ?? ""
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export function ShareFinanceView({
  books,
  selectedAccount,
  transactions,
  monthPeriods,
  selectedPeriod,
  onBack,
}: ShareFinanceViewProps) {
  const [bookFilter, setBookFilter] = React.useState<string>(selectedAccount)
  const [rangeMode, setRangeMode] = React.useState<ShareRangeMode>(
    selectedPeriod === "semua" ? "all" : "month"
  )
  const sortedMonthPeriods = React.useMemo(
    () => [...monthPeriods].sort((a, b) => b.id.localeCompare(a.id)),
    [monthPeriods]
  )
  const [selectedMonth, setSelectedMonth] = React.useState<string>(
    selectedPeriod !== "semua"
      ? selectedPeriod
      : sortedMonthPeriods[0]?.id ?? TODAY_ISO.slice(0, 7)
  )
  const [startDate, setStartDate] = React.useState<string>(
    `${TODAY_ISO.slice(0, 7)}-01`
  )
  const [endDate, setEndDate] = React.useState<string>(TODAY_ISO)
  const [showCategories, setShowCategories] = React.useState(true)
  const [cardTheme, setCardTheme] = React.useState<ShareCardTheme>("accent")
  const [selectedAccent, setSelectedAccent] = React.useState<AccentColor>(() =>
    getSavedAccentColor()
  )
  const [previewUrl, setPreviewUrl] = React.useState<string>("")
  const [busyAction, setBusyAction] = React.useState<"share" | "save" | null>(
    null
  )

  const bookLabel = React.useMemo(() => {
    if (bookFilter === "all") return "Semua Buku"
    return books.find((b) => b.id === bookFilter)?.label ?? "Buku Keuangan"
  }, [bookFilter, books])

  const filteredTx = React.useMemo(() => {
    const min7d = shiftDaysIso(TODAY_ISO, -6)
    const min30d = shiftDaysIso(TODAY_ISO, -29)

    return transactions.filter((tx) => {
      if (bookFilter !== "all" && tx.accountId !== bookFilter) return false
      if (rangeMode === "all") return true
      if (rangeMode === "month") return tx.periodId === selectedMonth
      if (rangeMode === "7d") return tx.dateIso >= min7d && tx.dateIso <= TODAY_ISO
      if (rangeMode === "30d") return tx.dateIso >= min30d && tx.dateIso <= TODAY_ISO
      if (rangeMode === "custom") {
        if (startDate && tx.dateIso < startDate) return false
        if (endDate && tx.dateIso > endDate) return false
        return true
      }
      return true
    })
  }, [transactions, bookFilter, rangeMode, selectedMonth, startDate, endDate])

  const periodLabel = React.useMemo(() => {
    if (rangeMode === "all") {
      if (filteredTx.length === 0) return "Seluruh Waktu"
      let minIso = filteredTx[0].dateIso
      let maxIso = filteredTx[0].dateIso
      for (const tx of filteredTx) {
        if (tx.dateIso < minIso) minIso = tx.dateIso
        if (tx.dateIso > maxIso) maxIso = tx.dateIso
      }
      const firstLabel = formatMonthYearIndo(minIso)
      const lastLabel = formatMonthYearIndo(maxIso)
      return firstLabel === lastLabel
        ? `Seluruh Waktu (${firstLabel})`
        : `Seluruh Waktu (${firstLabel} - ${lastLabel})`
    }
    if (rangeMode === "7d") return "7 Hari Terakhir"
    if (rangeMode === "30d") return "30 Hari Terakhir"
    if (rangeMode === "custom") {
      return `${formatShortIndoDate(startDate)} - ${formatShortIndoDate(endDate)}`
    }
    return (
      monthPeriods.find((p) => p.id === selectedMonth)?.label ?? selectedMonth
    )
  }, [
    rangeMode,
    filteredTx,
    startDate,
    endDate,
    monthPeriods,
    selectedMonth,
  ])

  const summary = React.useMemo(() => {
    let totalIncome = 0
    let totalExpense = 0
    const expenseByCat = new Map<CategoryKey, number>()

    for (const tx of filteredTx) {
      if (tx.type === "income") {
        totalIncome += tx.amount
      } else {
        totalExpense += tx.amount
        expenseByCat.set(
          tx.category,
          (expenseByCat.get(tx.category) ?? 0) + tx.amount
        )
      }
    }

    const topCategories: ShareCategoryItem[] = Array.from(expenseByCat.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cat, amount]) => ({
        label: CATEGORY_LABELS[cat] ?? cat,
        amount,
        percent: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
      }))

    return {
      totalIncome,
      totalExpense,
      netBalance: totalIncome - totalExpense,
      transactionCount: filteredTx.length,
      topCategories,
    }
  }, [filteredTx])

  React.useEffect(() => {
    const nowLabel = new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })

    const canvas = renderShareReceiptCanvas({
      bookLabel,
      periodLabel,
      totalIncome: summary.totalIncome,
      totalExpense: summary.totalExpense,
      netBalance: summary.netBalance,
      transactionCount: summary.transactionCount,
      topCategories: summary.topCategories,
      showCategories,
      theme: cardTheme,
      accentHex: selectedAccent.hex,
      accentFg: selectedAccent.fg,
      generatedAtLabel: nowLabel,
    })

    setPreviewUrl(canvas.toDataURL("image/png"))
  }, [bookLabel, periodLabel, summary, showCategories, cardTheme, selectedAccent])

  const getFileName = () => {
    const slug = periodLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
    return `Ticzy_${slug || "ringkasan"}_${Date.now()}.png`
  }

  const handleSaveImage = async () => {
    if (!previewUrl) return
    setBusyAction("save")
    const fileName = getFileName()

    try {
      const androidBridge = (
        window as Window & { TiczyAndroid?: TiczyAndroidBridge }
      ).TiczyAndroid

      if (androidBridge?.saveImageBase64) {
        const ok = androidBridge.saveImageBase64(previewUrl, fileName)
        if (ok) {
          toast.success("Gambar disimpan ke Galeri (Pictures/Ticzy).")
        } else {
          toast.error("Gagal menyimpan gambar ke perangkat.")
        }
        return
      }

      const isTauri =
        typeof window !== "undefined" && "__TAURI_INTERNALS__" in window

      if (isTauri) {
        const filePath = await save({
          title: "Simpan Gambar Ringkasan",
          defaultPath: fileName,
          filters: [{ name: "PNG Image", extensions: ["png"] }],
        })
        if (!filePath) return
        const bytes = dataUrlToUint8Array(previewUrl)
        await invoke("save_binary_file", {
          path: filePath,
          data: Array.from(bytes),
        })
        toast.success("Gambar ringkasan berhasil disimpan.")
        return
      }

      const link = document.createElement("a")
      link.href = previewUrl
      link.download = fileName
      link.click()
      toast.success("Gambar ringkasan diunduh.")
    } catch (err) {
      console.error("Save image error:", err)
      toast.error("Gagal menyimpan gambar.")
    } finally {
      setBusyAction(null)
    }
  }

  const handleShareImage = async () => {
    if (!previewUrl) return
    setBusyAction("share")
    const fileName = getFileName()

    try {
      const androidBridge = (
        window as Window & { TiczyAndroid?: TiczyAndroidBridge }
      ).TiczyAndroid

      if (androidBridge?.shareImageBase64) {
        const ok = androidBridge.shareImageBase64(
          previewUrl,
          fileName,
          "Bagikan Ringkasan Keuangan Ticzy"
        )
        if (!ok) {
          toast.error("Gagal membuka menu bagikan.")
        }
        return
      }

      const bytes = dataUrlToUint8Array(previewUrl)
      const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "image/png" })
      const file = new File([blob], fileName, { type: "image/png" })

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function" &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        await navigator.share({
          title: "Ringkasan Keuangan Ticzy",
          text: `Ringkasan keuangan (${periodLabel})`,
          files: [file],
        })
        return
      }

      await handleSaveImage()
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return
      }
      console.error("Share image error:", err)
      toast.error("Gagal membagikan gambar.")
    } finally {
      setBusyAction(null)
    }
  }

  const rangeOptions: {
    id: ShareRangeMode
    label: string
    icon: React.ReactNode
  }[] = [
    { id: "month", label: "Per Bulan", icon: <IconCalendar className="size-4" /> },
    { id: "7d", label: "7 Hari Terakhir", icon: <IconClock className="size-4" /> },
    { id: "30d", label: "30 Hari Terakhir", icon: <IconClock className="size-4" /> },
    {
      id: "custom",
      label: "Rentang Tanggal",
      icon: <IconCalendarEvent className="size-4" />,
    },
    { id: "all", label: "Seluruhnya", icon: <IconInfinity className="size-4" /> },
  ]

  const currentBook = books.find((b) => b.id === bookFilter)
  const currentRangeOption =
    rangeOptions.find((opt) => opt.id === rangeMode) ?? rangeOptions[0]
  const currentMonthLabel =
    monthPeriods.find((m) => m.id === selectedMonth)?.label ?? selectedMonth

  const themeOptions: { id: ShareCardTheme; label: string }[] = [
    { id: "accent", label: "Aksen" },
    { id: "light", label: "Putih" },
    { id: "dark", label: "Gelap" },
  ]

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {/* Top Header */}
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
          BAGIKAN KEUANGAN
        </h2>

        <div className="size-8" />
      </div>

      {/* Filter & Options */}
      <Card className="gap-0 rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardContent className="flex flex-col gap-4 p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* Buku Keuangan Dropdown */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                Buku Keuangan
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border/80 bg-background px-3 text-left text-xs font-semibold text-foreground transition-colors hover:bg-muted/40"
                    />
                  }
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {bookFilter === "all" ? (
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <IconLayersSubtract className="size-3.5" />
                      </span>
                    ) : (
                      <span
                        className="flex size-6 shrink-0 items-center justify-center rounded-full text-white"
                        style={{
                          backgroundColor: currentBook?.color ?? "#1E88E5",
                        }}
                      >
                        <BookIcon
                          icon={currentBook?.icon ?? "wallet"}
                          className="size-3.5"
                        />
                      </span>
                    )}
                    <span className="truncate">{bookLabel}</span>
                  </span>
                  <IconChevronDown className="size-4 shrink-0 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-52">
                  <DropdownMenuItem
                    onClick={() => setBookFilter("all")}
                    className="flex items-center justify-between gap-2.5"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <IconLayersSubtract className="size-3.5" />
                      </span>
                      <span className="font-medium">Semua Buku</span>
                    </span>
                    {bookFilter === "all" && (
                      <IconCheck className="size-4 text-primary" />
                    )}
                  </DropdownMenuItem>
                  {books.map((book) => (
                    <DropdownMenuItem
                      key={book.id}
                      onClick={() => setBookFilter(book.id)}
                      className="flex items-center justify-between gap-2.5"
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className="flex size-6 shrink-0 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: book.color ?? "#1E88E5" }}
                        >
                          <BookIcon icon={book.icon} className="size-3.5" />
                        </span>
                        <span className="truncate font-medium">{book.label}</span>
                      </span>
                      {bookFilter === book.id && (
                        <IconCheck className="size-4 text-primary" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Rentang Waktu Dropdown */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                Rentang Waktu
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border/80 bg-background px-3 text-left text-xs font-semibold text-foreground transition-colors hover:bg-muted/40"
                    />
                  }
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                      {currentRangeOption.icon}
                    </span>
                    <span className="truncate">{currentRangeOption.label}</span>
                  </span>
                  <IconChevronDown className="size-4 shrink-0 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-52">
                  {rangeOptions.map((opt) => (
                    <DropdownMenuItem
                      key={opt.id}
                      onClick={() => setRangeMode(opt.id)}
                      className="flex items-center justify-between gap-2.5"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                          {opt.icon}
                        </span>
                        <span className="font-medium">{opt.label}</span>
                      </span>
                      {rangeMode === opt.id && (
                        <IconCheck className="size-4 text-primary" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {rangeMode === "month" && monthPeriods.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                Pilih Bulan
              </span>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <button
                      type="button"
                      className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border/80 bg-background px-3 text-left text-xs font-semibold text-foreground transition-colors hover:bg-muted/40"
                    />
                  }
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                      <IconCalendar className="size-3.5" />
                    </span>
                    <span className="truncate">{currentMonthLabel}</span>
                  </span>
                  <IconChevronDown className="size-4 shrink-0 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-52">
                  {sortedMonthPeriods.map((m) => (
                    <DropdownMenuItem
                      key={m.id}
                      onClick={() => setSelectedMonth(m.id)}
                      className="flex items-center justify-between gap-2.5"
                    >
                      <span className="flex items-center gap-2.5">
                        <IconCalendar className="size-4 text-muted-foreground" />
                        <span className="font-medium">{m.label}</span>
                      </span>
                      {selectedMonth === m.id && (
                        <IconCheck className="size-4 text-primary" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}

          {rangeMode === "custom" && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Dari Tanggal
                </label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 rounded-xl border-border/80 bg-background text-xs"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-medium text-muted-foreground">
                  Sampai Tanggal
                </label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-9 rounded-xl border-border/80 bg-background text-xs"
                />
              </div>
            </div>
          )}

          {/* Tampilan & Warna Aksen Kartu */}
          <div className="flex flex-col gap-3 border-t border-border/60 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <IconPalette className="size-4 text-muted-foreground" />
                <div className="flex gap-1">
                  {themeOptions.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setCardTheme(t.id)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        cardTheme === t.id
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border/80 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCategories((v) => !v)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                  showCategories
                    ? "border-primary bg-primary/15 text-primary"
                    : "border-border/80 text-muted-foreground hover:text-foreground"
                }`}
              >
                {showCategories ? "✓ Rincian Kategori" : "Rincian Kategori"}
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                Warna Aksen Kartu
              </span>
              <div className="flex flex-wrap gap-2">
                {ACCENT_COLORS.map((color) => {
                  const active =
                    cardTheme === "accent" && selectedAccent.id === color.id
                  return (
                    <button
                      key={color.id}
                      type="button"
                      onClick={() => {
                        setSelectedAccent(color)
                        setCardTheme("accent")
                      }}
                      aria-label={`Pilih warna aksen ${color.label}`}
                      title={color.label}
                      className={`flex size-8 items-center justify-center rounded-full border-2 transition-transform hover:scale-105 ${
                        active
                          ? "border-foreground ring-2 ring-foreground/20"
                          : "border-foreground/20"
                      }`}
                      style={{ backgroundColor: color.hex }}
                    >
                      {active && (
                        <IconCheck
                          className={`size-3.5 ${
                            color.isLight
                              ? "text-neutral-900"
                              : "text-white drop-shadow"
                          }`}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Live Preview */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase">
            PRATINJAU GAMBAR
          </span>
          <span className="text-[11px] text-muted-foreground">
            {summary.transactionCount} transaksi
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border/80 bg-muted/30 p-2">
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Pratinjau ringkasan keuangan"
              className="mx-auto h-auto w-full max-w-md rounded-xl shadow-sm"
            />
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5 pb-4">
        <Button
          type="button"
          variant="outline"
          disabled={!previewUrl || busyAction !== null}
          onClick={handleSaveImage}
          className="h-11 rounded-full font-semibold"
        >
          <IconDownload className="size-4" />
          <span>{busyAction === "save" ? "Menyimpan..." : "Simpan PNG"}</span>
        </Button>

        <Button
          type="button"
          disabled={!previewUrl || busyAction !== null}
          onClick={handleShareImage}
          className="h-11 rounded-full font-semibold"
        >
          <IconShare className="size-4" />
          <span>{busyAction === "share" ? "Membagikan..." : "Bagikan"}</span>
        </Button>
      </div>
    </div>
  )
}
