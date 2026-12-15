import * as React from "react"
import {
  IconArrowRight,
  IconChartPie,
  IconDatabaseExport,
  IconWallet,
} from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface OnboardingSlide {
  id: string
  title: string
  description: string
  badge: string
  icon: React.ReactNode
}

const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    id: "track",
    badge: "01 • PENCATATAN CEPAT",
    title: "Catat Pemasukan & Pengeluaran",
    description:
      "Pantau arus kas harian dan bulanan secara ringkas dengan tampilan bersih, pencarian cepat, dan filter periode otomatis.",
    icon: <IconWallet className="size-8" />,
  },
  {
    id: "books",
    badge: "02 • MULTI BUKU & KATEGORI",
    title: "Pisahkan Buku Keuanganmu",
    description:
      "Kelola keuangan Pribadi, Bisnis, atau Tabungan dalam buku terpisah lengkap dengan analisis kategori dan grafik frekuensi.",
    icon: <IconChartPie className="size-8" />,
  },
  {
    id: "backup",
    badge: "03 • DATA LOKAL & BACKUP",
    title: "Aman di Perangkat & Siap Backup",
    description:
      "Data tersimpan secara lokal di SQLite dan dapat diekspor atau diimpor dalam format JSON kapan saja.",
    icon: <IconDatabaseExport className="size-8" />,
  },
]

interface OnboardingViewProps {
  onComplete: () => void
}

export function OnboardingView({ onComplete }: OnboardingViewProps) {
  const [step, setStep] = React.useState(0)
  const slide = ONBOARDING_SLIDES[step]
  const isLast = step === ONBOARDING_SLIDES.length - 1

  const handleNext = () => {
    if (isLast) {
      onComplete()
    } else {
      setStep((prev) => prev + 1)
    }
  }

  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-background px-4 py-8">
      <div className="flex w-full max-w-md flex-col gap-5">
        {/* Top Brand + Skip */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/ticzy-logo.png"
              alt="Logo Ticzy: Money Tracker"
              className="size-9 rounded-xl shadow-xs"
            />
            <div className="flex flex-col">
              <span className="text-sm font-bold tracking-tight text-foreground">
                Ticzy: Money Tracker
              </span>
              <span className="text-[11px] text-muted-foreground">
                Kelola keuangan lebih tenang
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onComplete}
            className="rounded-full text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            Lewati
          </Button>
        </div>

        {/* Slide Card */}
        <Card className="gap-0 overflow-hidden rounded-3xl border border-border/80 bg-card py-0 shadow-sm">
          <CardContent className="flex flex-col items-center gap-5 px-6 py-8 text-center">
            <div className="flex size-20 items-center justify-center rounded-3xl bg-primary/12 text-primary">
              {slide.icon}
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-bold tracking-[0.14em] text-primary uppercase">
                {slide.badge}
              </span>
              <h1 className="mt-1 text-xl font-bold tracking-tight text-foreground">
                {slide.title}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {slide.description}
              </p>
            </div>

            {/* Dots */}
            <div className="flex items-center gap-1.5 pt-1">
              {ONBOARDING_SLIDES.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  aria-label={`Langkah ${idx + 1}`}
                  onClick={() => setStep(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === step
                      ? "w-6 bg-primary"
                      : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/50"
                  }`}
                />
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Bottom CTA */}
        <div className="flex items-center gap-2.5">
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setStep((prev) => Math.max(0, prev - 1))}
              className="h-11 rounded-full px-5 font-semibold"
            >
              Kembali
            </Button>
          )}
          <Button
            type="button"
            onClick={handleNext}
            className="h-11 flex-1 rounded-full font-semibold"
          >
            <span>{isLast ? "Mulai Sekarang" : "Lanjut"}</span>
            <IconArrowRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
