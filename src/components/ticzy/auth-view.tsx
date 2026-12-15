import * as React from "react"
import {
  IconEye,
  IconEyeOff,
  IconLogin,
  IconUser,
  IconUserPlus,
} from "@tabler/icons-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

export interface AuthUser {
  id: string
  name: string
  email: string
  isGuest: boolean
}

interface StoredAccount {
  id: string
  name: string
  email: string
  password: string
}

const ACCOUNTS_STORAGE_KEY = "ticzy_registered_users"

function loadStoredAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : []
  } catch {
    return []
  }
}

function saveStoredAccounts(accounts: StoredAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts))
  } catch {
    // ignore storage errors
  }
}

interface AuthViewProps {
  onLoginSuccess: (user: AuthUser) => void
  onReplayOnboarding?: () => void
}

export function AuthView({
  onLoginSuccess,
  onReplayOnboarding,
}: AuthViewProps) {
  const [mode, setMode] = React.useState<"login" | "register">("login")
  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedEmail = email.trim().toLowerCase()
    const trimmedPassword = password.trim()

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      toast.error("Masukkan alamat email yang valid.")
      return
    }
    if (trimmedPassword.length < 6) {
      toast.error("Kata sandi minimal 6 karakter.")
      return
    }

    const accounts = loadStoredAccounts()

    if (mode === "register") {
      const trimmedName = name.trim()
      if (!trimmedName) {
        toast.error("Masukkan nama lengkap.")
        return
      }
      if (accounts.some((acc) => acc.email.toLowerCase() === trimmedEmail)) {
        toast.error("Email sudah terdaftar. Silakan masuk.")
        return
      }
      const newAccount: StoredAccount = {
        id:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `usr-${Date.now()}`,
        name: trimmedName,
        email: trimmedEmail,
        password: trimmedPassword,
      }
      saveStoredAccounts([...accounts, newAccount])
      toast.success(`Akun ${newAccount.name} berhasil dibuat.`)
      onLoginSuccess({
        id: newAccount.id,
        name: newAccount.name,
        email: newAccount.email,
        isGuest: false,
      })
      return
    }

    const matched = accounts.find(
      (acc) => acc.email.toLowerCase() === trimmedEmail
    )
    if (matched) {
      if (matched.password !== trimmedPassword) {
        toast.error("Kata sandi tidak sesuai.")
        return
      }
      toast.success(`Selamat datang kembali, ${matched.name}!`)
      onLoginSuccess({
        id: matched.id,
        name: matched.name,
        email: matched.email,
        isGuest: false,
      })
      return
    }

    // Allow local quick sign-in if no account registered yet for this email
    const derivedName = trimmedEmail.split("@")[0].toUpperCase()
    const fallbackUser: AuthUser = {
      id: "00000000-0000-4000-8000-000000000001",
      name:
        trimmedEmail === "parzivalxdd@gmail.com"
          ? "MUHAMMAD KHOLIS"
          : derivedName,
      email: trimmedEmail,
      isGuest: false,
    }
    toast.success(`Berhasil masuk sebagai ${fallbackUser.name}.`)
    onLoginSuccess(fallbackUser)
  }

  const handleGuestLogin = () => {
    const guestUser: AuthUser = {
      id: "guest",
      name: "Tamu (Guest)",
      email: "Mode Lokal • Tanpa Akun",
      isGuest: true,
    }
    toast.info("Masuk dalam mode Tamu (Guest).")
    onLoginSuccess(guestUser)
  }

  return (
    <div className="flex min-h-svh w-full items-center justify-center bg-background px-4 py-8">
      <div className="flex w-full max-w-md flex-col gap-5">
        {/* Brand Header */}
        <div className="flex flex-col items-center gap-2.5 text-center">
          <img
            src="/ticzy-logo.png"
            alt="Logo Ticzy: Money Tracker"
            className="size-16 rounded-2xl shadow-sm"
          />
          <div className="flex flex-col gap-0.5">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Ticzy: Money Tracker
            </h1>
            <p className="text-xs text-muted-foreground">
              {mode === "login"
                ? "Masuk untuk melanjutkan pencatatan keuanganmu"
                : "Buat akun baru untuk mulai mencatat keuangan"}
            </p>
          </div>
        </div>

        <Card className="gap-0 rounded-3xl border border-border/80 bg-card py-0 shadow-sm">
          <CardContent className="flex flex-col gap-4 p-5">
            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`h-9 rounded-full text-xs font-semibold transition-colors ${
                  mode === "login"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`h-9 rounded-full text-xs font-semibold transition-colors ${
                  mode === "register"
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Daftar
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              {mode === "register" && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-foreground">
                    Nama Lengkap
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Muhammad Kholis"
                    className="h-11 rounded-xl border-border/80 bg-background/60 text-sm shadow-none"
                  />
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Email
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  autoComplete="email"
                  className="h-11 rounded-xl border-border/80 bg-background/60 text-sm shadow-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Kata Sandi
                </label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    className="h-11 rounded-xl border-border/80 bg-background/60 pr-10 text-sm shadow-none"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <IconEyeOff className="size-4" />
                    ) : (
                      <IconEye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="mt-1 h-11 w-full rounded-full font-semibold"
              >
                {mode === "login" ? (
                  <>
                    <IconLogin className="size-4" />
                    <span>Masuk</span>
                  </>
                ) : (
                  <>
                    <IconUserPlus className="size-4" />
                    <span>Daftar Akun</span>
                  </>
                )}
              </Button>
            </form>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-[11px] font-medium text-muted-foreground">
                atau
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>

            {/* Sign in as Guest */}
            <Button
              type="button"
              variant="outline"
              onClick={handleGuestLogin}
              className="h-11 w-full rounded-full font-semibold"
            >
              <IconUser className="size-4" />
              <span>Sign in as Guest</span>
            </Button>
          </CardContent>
        </Card>

        {onReplayOnboarding && (
          <div className="text-center">
            <button
              type="button"
              onClick={onReplayOnboarding}
              className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              Lihat pengenalan aplikasi (Onboarding)
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
