import * as React from "react"
import {
  IconArrowsTransferUpDown,
  IconChevronRight,
  IconCloud,
  IconLogin,
  IconLogout,
  IconPencil,
  IconSettings,
  IconUser,
  IconWallet,
} from "@tabler/icons-react"
import { toast } from "sonner"

import type { AuthUser } from "@/components/ticzy/auth-view"
import { ResponsiveDialog } from "@/components/ticzy/responsive-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
  transactions,
  onUpdateProfileName,
  onOpenManageBooks,
  onOpenSupabaseSync,
  onOpenImportExport,
  onOpenSettings,
  onLogout,
}: ProfileViewProps) {
  const [editOpen, setEditOpen] = React.useState(false)
  const [nameInput, setNameInput] = React.useState(authUser?.name ?? "")

  const isGuest = authUser?.isGuest ?? true
  const displayName = authUser?.name ?? "Tamu (Guest)"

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
      icon: <IconWallet className="size-4" />,
      onClick: onOpenManageBooks,
    },
    {
      id: "sync",
      label: "Sinkronisasi Data",
      icon: <IconCloud className="size-4" />,
      onClick: onOpenSupabaseSync,
    },
    {
      id: "import-export",
      label: "Import & Export JSON",
      icon: <IconArrowsTransferUpDown className="size-4" />,
      onClick: onOpenImportExport,
    },
    {
      id: "settings",
      label: "Pengaturan",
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
        <CardContent className="flex items-center justify-between gap-3 p-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar className="size-11 shrink-0 border border-border">
              <AvatarFallback className="bg-primary text-sm font-bold text-primary-foreground">
                {isGuest ? <IconUser className="size-5" /> : initials}
              </AvatarFallback>
            </Avatar>

            <span className="truncate text-sm font-bold text-foreground sm:text-base">
              {displayName}
            </span>
          </div>

          {isGuest ? (
            <Button
              type="button"
              size="sm"
              onClick={onLogout}
              className="h-8 shrink-0 rounded-full px-3.5 text-xs font-semibold"
            >
              <IconLogin className="size-3.5" />
              <span>Masuk</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={openEditProfile}
              aria-label="Edit Nama"
              className="size-8 shrink-0 rounded-full"
            >
              <IconPencil className="size-3.5" />
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Account Overview Stats */}
      <div className="grid grid-cols-2 gap-2.5">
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
                <span className="text-sm font-medium text-foreground">
                  {item.label}
                </span>
              </div>
              <IconChevronRight className="size-4 text-muted-foreground" />
            </button>
          ))}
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
