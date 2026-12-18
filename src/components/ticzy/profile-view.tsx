import * as React from "react"
import {
  IconArrowDownLeft,
  IconArrowsTransferUpDown,
  IconArrowUpRight,
  IconBrandGoogle,
  IconCheck,
  IconChevronRight,
  IconCloud,
  IconKey,
  IconLink,
  IconLogin,
  IconLogout,
  IconMail,
  IconPencil,
  IconScale,
  IconSettings,
  IconUser,
  IconWallet,
} from "@tabler/icons-react"
import { toast } from "sonner"

import type { AuthUser } from "@/components/ticzy/auth-view"
import { ResponsiveDialog } from "@/components/ticzy/responsive-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  formatRupiah,
  type AccountBook,
  type TiczyTransaction,
} from "@/data/ticzy-data"
import {
  isSupabaseConfigured,
  supabase,
  translateSupabaseAuthError,
} from "@/lib/supabase"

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
  const [providers, setProviders] = React.useState<string[]>(
    authUser?.providers ?? []
  )
  const [passwordConfigured, setPasswordConfigured] = React.useState(false)
  const [passwordOpen, setPasswordOpen] = React.useState(false)
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [authActionBusy, setAuthActionBusy] = React.useState(false)

  const isGuest = authUser?.isGuest ?? true
  const displayName = authUser?.name ?? "Tamu (Guest)"

  React.useEffect(() => {
    if (isGuest || !isSupabaseConfigured()) return
    let active = true
    supabase.auth
      .getUserIdentities()
      .then(({ data }) => {
        if (!active || !data?.identities) return
        const list = Array.from(new Set(data.identities.map((i) => i.provider)))
        setProviders(list)
      })
      .catch(() => {
        // fallback to authUser.providers
      })
    return () => {
      active = false
    }
  }, [isGuest, authUser?.id])

  const hasEmailIdentity = providers.includes("email") || passwordConfigured
  const hasGoogleIdentity = providers.includes("google")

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

  const { totalIncome, totalExpense, netBalance, savingRate } =
    React.useMemo(() => {
      let income = 0
      let expense = 0
      for (const tx of transactions) {
        if (tx.type === "income") income += tx.amount
        else expense += tx.amount
      }
      const net = income - expense
      const rate = income > 0 ? Math.round((net / income) * 100) : 0
      return {
        totalIncome: income,
        totalExpense: expense,
        netBalance: net,
        savingRate: rate,
      }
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

  const handleLinkGoogle = async () => {
    if (authActionBusy || !isSupabaseConfigured()) return
    setAuthActionBusy(true)
    try {
      const { error } = await supabase.auth.linkIdentity({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            prompt: "select_account",
          },
        },
      })
      if (error) {
        toast.error(translateSupabaseAuthError(error.message))
        setAuthActionBusy(false)
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal menghubungkan akun Google."
      toast.error(translateSupabaseAuthError(msg))
      setAuthActionBusy(false)
    }
  }

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (authActionBusy || !isSupabaseConfigured()) return
    if (newPassword.trim().length < 6) {
      toast.error("Kata sandi minimal 6 karakter.")
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error("Konfirmasi kata sandi tidak cocok.")
      return
    }

    setAuthActionBusy(true)
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword.trim(),
      })
      if (error) {
        toast.error(translateSupabaseAuthError(error.message))
        return
      }
      setPasswordConfigured(true)
      setPasswordOpen(false)
      setNewPassword("")
      setConfirmPassword("")
      toast.success(
        "Kata sandi berhasil disimpan. Anda kini bisa masuk dengan Email & Kata Sandi."
      )
      const { data } = await supabase.auth.getUserIdentities()
      if (data?.identities) {
        setProviders(Array.from(new Set(data.identities.map((i) => i.provider))))
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal menyimpan kata sandi."
      toast.error(translateSupabaseAuthError(msg))
    } finally {
      setAuthActionBusy(false)
    }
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
      <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardContent className="p-0">
          <div className="grid grid-cols-2 divide-x divide-border/60">
            <div className="flex min-w-0 flex-col gap-0.5 px-3.5 py-2.5 sm:px-4 sm:py-3">
              <div className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
                <IconArrowDownLeft className="size-3.5 shrink-0" />
                <span className="truncate">Pemasukan</span>
              </div>
              <span className="truncate text-sm font-bold tabular-nums text-foreground sm:text-base">
                {formatRupiah(totalIncome)}
              </span>
            </div>

            <div className="flex min-w-0 flex-col gap-0.5 px-3.5 py-2.5 sm:px-4 sm:py-3">
              <div className="flex items-center gap-1 text-[10px] font-semibold tracking-wider text-rose-600 uppercase dark:text-rose-400">
                <IconArrowUpRight className="size-3.5 shrink-0" />
                <span className="truncate">Pengeluaran</span>
              </div>
              <span className="truncate text-sm font-bold tabular-nums text-foreground sm:text-base">
                {formatRupiah(totalExpense)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/25 px-3.5 py-2 sm:px-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
              <IconScale className="size-3.5 shrink-0 text-primary" />
              <span>Selisih Bersih</span>
              {totalIncome > 0 && (
                <span className="rounded-full bg-primary/12 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-primary">
                  {savingRate}%
                </span>
              )}
            </div>
            <span
              className={`text-sm font-bold tabular-nums ${
                netBalance >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formatRupiah(netBalance, true)}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Connected Sign-In Methods (for authenticated non-guest users) */}
      {!isGuest && (
        <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="flex flex-col divide-y divide-border/60 p-0">
            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <IconMail className="size-4" />
                </div>
                <div className="min-w-0">
                  <span className="block truncate text-sm font-medium text-foreground">
                    Email &amp; Kata Sandi
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {authUser?.email}
                  </span>
                </div>
              </div>
              {hasEmailIdentity ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <Badge
                    variant="secondary"
                    className="rounded-full bg-emerald-500/15 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    <IconCheck className="mr-1 size-3" />
                    Aktif
                  </Badge>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setPasswordOpen(true)}
                    className="h-7 rounded-full px-2.5 text-xs"
                  >
                    Ubah
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={authActionBusy}
                  onClick={() => setPasswordOpen(true)}
                  className="h-8 shrink-0 rounded-full px-3 text-xs font-semibold"
                >
                  <IconKey className="size-3.5" />
                  <span>Tambah Sandi</span>
                </Button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <IconBrandGoogle className="size-4" />
                </div>
                <div className="min-w-0">
                  <span className="block truncate text-sm font-medium text-foreground">
                    Akun Google
                  </span>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    {hasGoogleIdentity
                      ? "Terhubung untuk login cepat"
                      : "Belum terhubung ke Google"}
                  </span>
                </div>
              </div>
              {hasGoogleIdentity ? (
                <Badge
                  variant="secondary"
                  className="shrink-0 rounded-full bg-emerald-500/15 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                >
                  <IconCheck className="mr-1 size-3" />
                  Terhubung
                </Badge>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={authActionBusy}
                  onClick={handleLinkGoogle}
                  className="h-8 shrink-0 rounded-full px-3 text-xs font-semibold"
                >
                  <IconLink className="size-3.5" />
                  <span>Hubungkan</span>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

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

      {/* Add / Update Password Modal/Drawer */}
      <ResponsiveDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
        headerCentered
        title={hasEmailIdentity ? "Ubah Kata Sandi" : "Tambah Kata Sandi Email"}
        description="Atur kata sandi agar akun Anda bisa masuk dengan Email & Kata Sandi"
      >
        <form
          onSubmit={handleSavePassword}
          className="flex flex-col gap-3 pt-2"
        >
          <Input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Kata sandi baru (minimal 6 karakter)"
            autoComplete="new-password"
            className="h-11 rounded-xl border-border/80 bg-background/60 text-sm shadow-none"
          />
          <Input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi kata sandi baru"
            autoComplete="new-password"
            className="h-11 rounded-xl border-border/80 bg-background/60 text-sm shadow-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={authActionBusy}
              onClick={() => setPasswordOpen(false)}
              className="h-10 rounded-full font-semibold"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={authActionBusy}
              className="h-10 rounded-full font-semibold"
            >
              {authActionBusy ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </ResponsiveDialog>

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
