import * as React from "react"
import {
  IconArrowsTransferUpDown,
  IconChevronRight,
  IconCloud,
  IconDeviceDesktop,
  IconLogin,
  IconLogout,
  IconMoon,
  IconPencil,
  IconSettings,
  IconSun,
  IconUser,
  IconWallet,
} from "@tabler/icons-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"

import type { AuthUser } from "@/components/ticzy/auth-view"
import { ResponsiveDialog } from "@/components/ticzy/responsive-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  formatRupiah,
  type AccountBook,
  type TiczyTransaction,
} from "@/data/ticzy-data"

interface ProfileViewProps {
  authUser: AuthUser | null
  books: AccountBook[]
  transactions: TiczyTransaction[]
  onUpdateProfileName: (newName: string) => void
  onOpenManageBooks: () => void
  onOpenSupabaseSync: () => void
  onOpenImportExport: () => void
  onOpenSettings: () => void
  onLogout: () => void
}

export function ProfileView({
  authUser,
  books,
  transactions,
  onUpdateProfileName,
  onOpenManageBooks,
  onOpenSupabaseSync,
  onOpenImportExport,
  onOpenSettings,
  onLogout,
}: ProfileViewProps) {
  const { theme, setTheme } = useTheme()
  const [editOpen, setEditOpen] = React.useState(false)
  const [nameInput, setNameInput] = React.useState(authUser?.name ?? "")

  const isGuest = authUser?.isGuest ?? true
  const displayName = authUser?.name ?? "Tamu (Guest)"
  const displayEmail = authUser?.email ?? "Mode Lokal"

  const initials = authUser
    ? authUser.isGuest
      ? "G"
      : authUser.name
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() ?? "")
          .join("") || "U"
    : "?"

  const totalBalance = React.useMemo(() => {
    let income = 0
    let expense = 0
    for (const tx of transactions) {
      if (tx.type === "income") income += tx.amount
      else expense += tx.amount
    }
    return income - expense
  }, [transactions])

  const openEditProfile = () => {
    setNameInput(displayName)
    setEditOpen(true)
  }

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = nameInput.trim()
    if (!trimmed) {
      toast.error("Nama tidak boleh kosong.")
      return
    }
    onUpdateProfileName(trimmed)
    setEditOpen(false)
    toast.success("Nama profil berhasil diperbarui.")
  }

  const quickLinks = [
    {
      id: "books",
      label: "Kelola Buku",
      subtitle: `${books.length} buku keuangan`,
      icon: <IconWallet className="size-4" />,
      onClick: onOpenManageBooks,
    },
    {
      id: "sync",
      label: "Sinkronisasi Data",
      subtitle: isGuest
        ? "Masuk akun untuk sinkronisasi cloud"
        : "Sinkronisasi otomatis aktif",
      icon: <IconCloud className="size-4" />,
      onClick: onOpenSupabaseSync,
    },
    {
      id: "import-export",
      label: "Import & Export JSON",
      subtitle: `${transactions.length} transaksi tersimpan`,
      icon: <IconArrowsTransferUpDown className="size-4" />,
      onClick: onOpenImportExport,
    },
    {
      id: "settings",
      label: "Pengaturan",
      subtitle: "Preferensi & tentang aplikasi",
      icon: <IconSettings className="size-4" />,
      onClick: onOpenSettings,
    },
  ]

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {/* Section Title */}
      <div className="flex items-center gap-2">
        <span className="h-3.5 w-1 rounded-full bg-foreground" />
        <h2 className="text-xs font-bold tracking-[0.14em] uppercase">
          PROFIL PENGGUNA
        </h2>
      </div>

      {/* User Identity Card */}
      <Card className="gap-0 rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <Avatar className="size-14 border border-border">
              <AvatarFallback className="bg-primary text-base font-bold text-primary-foreground">
                {isGuest ? <IconUser className="size-6" /> : initials}
              </AvatarFallback>
            </Avatar>

            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-base font-bold text-foreground">
                  {displayName}
                </span>
                <Badge
                  variant="secondary"
                  className={`rounded-full text-[10px] font-semibold ${
                    isGuest
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  }`}
                >
                  {isGuest ? "Mode Tamu" : "Akun Aktif"}
                </Badge>
              </div>
              <span className="truncate text-xs text-muted-foreground">
                {displayEmail}
              </span>
            </div>
          </div>

          {isGuest ? (
            <Button
              type="button"
              size="sm"
              onClick={onLogout}
              className="h-9 rounded-full px-4 font-semibold"
            >
              <IconLogin className="size-4" />
              <span>Masuk / Daftar</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={openEditProfile}
              className="h-9 rounded-full px-4 font-semibold"
            >
              <IconPencil className="size-4" />
              <span>Edit Nama</span>
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Account Overview Stats */}
      <div className="grid grid-cols-3 gap-2.5">
        <Card className="gap-0 rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="p-3 text-center">
            <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Total Buku
            </span>
            <span className="mt-1 block text-lg font-bold tabular-nums text-foreground">
              {books.length}
            </span>
          </CardContent>
        </Card>
        <Card className="gap-0 rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="p-3 text-center">
            <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Transaksi
            </span>
            <span className="mt-1 block text-lg font-bold tabular-nums text-foreground">
              {transactions.length}
            </span>
          </CardContent>
        </Card>
        <Card className="gap-0 rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="p-3 text-center">
            <span className="block text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
              Total Saldo
            </span>
            <span
              className={`mt-1 block truncate text-sm font-bold tabular-nums sm:text-base ${
                totalBalance < 0
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }`}
            >
              {formatRupiah(totalBalance)}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Quick Access Menu */}
      <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardHeader className="border-b px-4 py-3">
          <CardTitle className="text-xs font-bold tracking-[0.12em] uppercase">
            AKSES CEPAT
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col divide-y divide-border/60 p-0">
          {quickLinks.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  {item.icon}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground">
                    {item.label}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {item.subtitle}
                  </span>
                </div>
              </div>
              <IconChevronRight className="size-4 text-muted-foreground" />
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Theme Selector */}
      <Card className="gap-0 rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardHeader className="border-b px-4 py-3">
          <CardTitle className="text-xs font-bold tracking-[0.12em] uppercase">
            TEMA TAMPILAN
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-2 p-4">
          <Button
            type="button"
            size="sm"
            variant={theme === "light" ? "default" : "outline"}
            onClick={() => setTheme("light")}
            className="h-10 rounded-full font-semibold"
          >
            <IconSun className="size-4" />
            <span>Terang</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant={theme === "dark" ? "default" : "outline"}
            onClick={() => setTheme("dark")}
            className="h-10 rounded-full font-semibold"
          >
            <IconMoon className="size-4" />
            <span>Gelap</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant={!theme || theme === "system" ? "default" : "outline"}
            onClick={() => setTheme("system")}
            className="h-10 rounded-full font-semibold"
          >
            <IconDeviceDesktop className="size-4" />
            <span>Sistem</span>
          </Button>
        </CardContent>
      </Card>

      {/* Logout Button */}
      <Button
        type="button"
        variant={isGuest ? "outline" : "destructive"}
        onClick={onLogout}
        className="h-11 w-full rounded-full font-semibold"
      >
        {isGuest ? (
          <>
            <IconLogin className="size-4" />
            <span>Masuk / Daftar Akun</span>
          </>
        ) : (
          <>
            <IconLogout className="size-4" />
            <span>Keluar dari Akun</span>
          </>
        )}
      </Button>

      {/* Edit Name Modal/Drawer */}
      <ResponsiveDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        headerCentered
        title="Edit Nama Profil"
        description="Perbarui nama tampilan akun Anda"
      >
        <form onSubmit={handleSaveName} className="flex flex-col gap-3 pt-2">
          <Input
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Nama Lengkap"
            className="h-11 rounded-xl border-border/80 bg-background/60 text-sm shadow-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditOpen(false)}
              className="h-10 rounded-full font-semibold"
            >
              Batal
            </Button>
            <Button
              type="submit"
              className="h-10 rounded-full font-semibold"
            >
              Simpan
            </Button>
          </div>
        </form>
      </ResponsiveDialog>
    </section>
  )
}
