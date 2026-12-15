import * as React from "react"
import {
  IconArrowLeft,
  IconBrandWhatsapp,
  IconCheck,
  IconChevronRight,
  IconDeviceMobile,
  IconInfoCircle,
  IconLanguage,
  IconShieldCheck,
  IconSun,
} from "@tabler/icons-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"

import { ResponsiveDialog } from "@/components/ticzy/responsive-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

const ACCENT_COLORS = [
  { id: "teal", hex: "#005361", fg: "#FFFFFF", isLight: false, label: "Teal (Default)" },
  { id: "lime", hex: "#A3E635", fg: "#1A1612", isLight: true, label: "Lime" },
  { id: "yellow", hex: "#FACC15", fg: "#1A1612", isLight: true, label: "Kuning" },
  { id: "blue", hex: "#2563EB", fg: "#FFFFFF", isLight: false, label: "Biru" },
  { id: "pink", hex: "#EC4899", fg: "#FFFFFF", isLight: false, label: "Pink" },
  { id: "orange", hex: "#EA580C", fg: "#FFFFFF", isLight: false, label: "Oranye" },
  { id: "red", hex: "#EF4444", fg: "#FFFFFF", isLight: false, label: "Merah" },
  { id: "purple", hex: "#A855F7", fg: "#FFFFFF", isLight: false, label: "Ungu" },
  { id: "emerald", hex: "#10B981", fg: "#052E16", isLight: true, label: "Emerald" },
  { id: "amber", hex: "#F59E0B", fg: "#1A1612", isLight: true, label: "Amber" },
]

interface SettingsViewProps {
  onBack: () => void
}

export function SettingsView({ onBack }: SettingsViewProps) {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  const [language, setLanguage] = React.useState<"ID" | "EN">("ID")
  const [accentHex, setAccentHex] = React.useState("#005361")
  const [aboutOpen, setAboutOpen] = React.useState(false)

  const handleSelectAccent = (color: (typeof ACCENT_COLORS)[number]) => {
    setAccentHex(color.hex)
    const root = document.documentElement
    root.style.setProperty("--primary", color.hex)
    root.style.setProperty("--primary-foreground", color.fg)
    root.style.setProperty("--sidebar-primary", color.hex)
    root.style.setProperty("--sidebar-primary-foreground", color.fg)
    root.style.setProperty("--ring", color.hex)
    toast.success(`Warna aksen diubah ke ${color.label}.`)
  }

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
          PENGATURAN
        </h2>

        <div className="size-8" />
      </div>

      {/* TAMPILAN */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-col gap-1 px-1">
          <h3 className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase">
            TAMPILAN
          </h3>
          <span className="h-0.5 w-8 rounded-full bg-foreground" />
        </div>

        <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="divide-y divide-border/60 p-0">
            {/* Mode Gelap */}
            <div
              role="switch"
              aria-checked={isDark}
              tabIndex={0}
              onClick={() => setTheme(isDark ? "light" : "dark")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault()
                  setTheme(isDark ? "light" : "dark")
                }
              }}
              className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <IconSun className="size-4.5" />
                </div>
                <span className="text-sm font-medium text-foreground">
                  Mode Gelap
                </span>
              </div>

              <div
                className={`relative flex h-6 w-11 items-center rounded-full border border-border transition-colors ${
                  isDark ? "bg-primary" : "bg-background"
                }`}
              >
                <span
                  className={`size-4 rounded-full transition-transform ${
                    isDark
                      ? "translate-x-5.5 bg-primary-foreground"
                      : "translate-x-1 bg-primary"
                  }`}
                />
              </div>
            </div>

            {/* Bahasa */}
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-emerald-950">
                  <IconLanguage className="size-4.5" />
                </div>
                <span className="text-sm font-medium text-foreground">
                  Bahasa
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={language === "ID" ? "default" : "outline"}
                  onClick={() => {
                    setLanguage("ID")
                    toast.success("Bahasa diatur ke Indonesia (ID).")
                  }}
                  className="h-7 rounded-full px-3 text-xs font-bold"
                >
                  ID
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={language === "EN" ? "default" : "outline"}
                  onClick={() => {
                    setLanguage("EN")
                    toast.success("Language set to English (EN).")
                  }}
                  className="h-7 rounded-full px-3 text-xs font-bold"
                >
                  EN
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* WARNA AKSEN */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-col gap-1 px-1">
          <h3 className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase">
            WARNA AKSEN
          </h3>
          <span className="h-0.5 w-8 rounded-full bg-foreground" />
        </div>

        <Card className="gap-0 rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="grid grid-cols-6 gap-3 p-4 sm:flex sm:flex-wrap">
            {ACCENT_COLORS.map((color) => {
              const active = accentHex === color.hex
              return (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => handleSelectAccent(color)}
                  aria-label={`Pilih warna ${color.label}`}
                  title={color.label}
                  className={`flex size-10 items-center justify-center rounded-full border-2 transition-transform hover:scale-105 ${
                    active
                      ? "border-foreground ring-2 ring-foreground/20"
                      : "border-foreground/20"
                  }`}
                  style={{ backgroundColor: color.hex }}
                >
                  {active && (
                    <IconCheck
                      className={`size-4 ${
                        color.isLight ? "text-neutral-900" : "text-white drop-shadow"
                      }`}
                    />
                  )}
                </button>
              )
            })}
          </CardContent>
        </Card>
      </section>

      {/* INFORMASI */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-col gap-1 px-1">
          <h3 className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase">
            INFORMASI
          </h3>
          <span className="h-0.5 w-8 rounded-full bg-foreground" />
        </div>

        <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="divide-y divide-border/60 p-0">
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <IconInfoCircle className="size-4.5" />
                </div>
                <span className="text-sm font-medium text-foreground">
                  Tentang Aplikasi
                </span>
              </div>
              <IconChevronRight className="size-4 text-muted-foreground" />
            </button>

            <a
              href="https://www.parzello.my.id/apps/privacy-policy/ticzy"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-emerald-950">
                  <IconShieldCheck className="size-4.5" />
                </div>
                <span className="text-sm font-medium text-foreground">
                  Kebijakan Privasi
                </span>
              </div>
              <IconChevronRight className="size-4 text-muted-foreground" />
            </a>

            <a
              href="https://wa.me/6285161787501"
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-emerald-950">
                  <IconBrandWhatsapp className="size-4.5" />
                </div>
                <span className="text-sm font-medium text-foreground">
                  Hubungi Kami
                </span>
              </div>
              <IconChevronRight className="size-4 text-muted-foreground" />
            </a>
          </CardContent>
        </Card>
      </section>

      {/* VERSI APLIKASI */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-col gap-1 px-1">
          <h3 className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase">
            VERSI APLIKASI
          </h3>
          <span className="h-0.5 w-8 rounded-full bg-foreground" />
        </div>

        <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <IconDeviceMobile className="size-4.5" />
              </div>
              <span className="text-sm font-medium text-foreground">Versi</span>
            </div>
            <span className="text-sm font-semibold tabular-nums text-muted-foreground">
              1.3.1
            </span>
          </CardContent>
        </Card>
      </section>

      {/* About Dialog (Modal on Desktop, Bottom Drawer on Mobile) */}
      <ResponsiveDialog
        open={aboutOpen}
        onOpenChange={setAboutOpen}
        headerCentered
        title="Ticzy: Money Tracker"
        titleClassName="text-center text-base font-bold tracking-tight"
        description="Versi 1.3.1"
        footer={
          <Button
            type="button"
            onClick={() => setAboutOpen(false)}
            className="h-10 w-full rounded-full font-semibold"
          >
            Tutup
          </Button>
        }
      >
        <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-muted/40 p-4 text-sm leading-relaxed text-foreground">
          <div className="flex items-center gap-3">
            <img
              src="/ticzy-logo.png"
              alt="Logo Ticzy: Money Tracker"
              className="size-11 rounded-xl shadow-xs"
            />
            <div className="flex flex-col">
              <span className="font-bold text-foreground">
                Ticzy: Money Tracker
              </span>
              <span className="text-xs text-muted-foreground">
                Pencatat Keuangan Pribadi
              </span>
            </div>
          </div>
          <p>
            <strong>Ticzy: Money Tracker</strong> adalah aplikasi pencatat keuangan pribadi yang
            dirancang untuk membantu memantau pemasukan, pengeluaran, kategori,
            dan rekap arus kas harian maupun bulanan secara cepat dan ringkas.
          </p>
          <p className="text-xs text-muted-foreground">
            Dikembangkan oleh Parzello • Data transaksi tersimpan secara lokal
            dan mendukung ekspor/impor JSON.
          </p>
        </div>
      </ResponsiveDialog>
    </div>
  )
}
