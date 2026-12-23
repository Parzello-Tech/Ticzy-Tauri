import * as React from "react"
import { invoke } from "@tauri-apps/api/core"
import { listen } from "@tauri-apps/api/event"
import { openUrl } from "@tauri-apps/plugin-opener"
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
import {
  isSupabaseConfigured,
  mapSupabaseUserToAuthUser,
  supabase,
  translateSupabaseAuthError,
} from "@/lib/supabase"

export interface AuthUser {
  id: string
  name: string
  email: string
  isGuest: boolean
  providers?: string[]
}

interface AndroidGoogleSignInResult {
  idToken?: string
  code?: string
  error?: string
}

interface DesktopOAuthCallbackPayload {
  query: string
  hash: string
}

function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__)
  )
}

declare global {
  interface Window {
    TiczyAndroid?: {
      signInWithGoogle?: (webClientId: string, hashedNonce: string) => void
    }
    __ticzyGoogleSignInCallback?: (result: AndroidGoogleSignInResult) => void
  }
}

async function createGoogleNonce(): Promise<{
  rawNonce: string
  hashedNonce: string
}> {
  if (
    typeof window === "undefined" ||
    !window.crypto?.subtle ||
    !window.crypto?.getRandomValues
  ) {
    return { rawNonce: "", hashedNonce: "" }
  }
  const bytes = new Uint8Array(16)
  window.crypto.getRandomValues(bytes)
  const rawNonce = Array.from(bytes, (b) =>
    b.toString(16).padStart(2, "0")
  ).join("")
  const digest = await window.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(rawNonce)
  )
  const hashedNonce = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("")
  return { rawNonce, hashedNonce }
}

function requestAndroidGoogleIdToken(
  webClientId: string,
  hashedNonce: string
): Promise<AndroidGoogleSignInResult> {
  return new Promise((resolve) => {
    const androidBridge = window.TiczyAndroid
    if (typeof androidBridge?.signInWithGoogle !== "function") {
      resolve({ code: "unavailable", error: "Bridge Android tidak tersedia." })
      return
    }
    window.__ticzyGoogleSignInCallback = (result) => {
      delete window.__ticzyGoogleSignInCallback
      resolve(result ?? { code: "unknown", error: "Respons kosong." })
    }
    try {
      androidBridge.signInWithGoogle(webClientId, hashedNonce)
    } catch (err) {
      delete window.__ticzyGoogleSignInCallback
      resolve({
        code: "bridge_error",
        error:
          err instanceof Error
            ? err.message
            : "Gagal memanggil bridge Android.",
      })
    }
  })
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.23 1.16-3.25 0-6.01-2.19-6.99-5.15H1.01v3.14C3.03 21.15 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.01 14c-.25-.73-.39-1.52-.39-2.33 0-.81.14-1.6.39-2.33V6.2H1.01C.37 7.47 0 8.9 0 10.42c0 1.52.37 2.95 1.01 4.22l4-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.03 2.85 1.01 7.01l4 3.14C5.99 6.94 8.75 4.75 12 4.75Z"
      />
    </svg>
  )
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
  const [submitting, setSubmitting] = React.useState(false)
  const [infoMessage, setInfoMessage] = React.useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return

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
    if (!isSupabaseConfigured()) {
      toast.error("Konfigurasi Supabase belum tersedia.")
      return
    }

    setInfoMessage(null)
    setSubmitting(true)

    try {
      if (mode === "register") {
        const trimmedName = name.trim()
        if (!trimmedName) {
          toast.error("Masukkan nama lengkap.")
          return
        }

        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password: trimmedPassword,
          options: {
            data: {
              full_name: trimmedName,
            },
          },
        })

        if (error) {
          toast.error(translateSupabaseAuthError(error.message))
          return
        }

        if (data.user && data.user.identities && data.user.identities.length === 0) {
          toast.error(
            "Email sudah terdaftar atau terhubung dengan Google. Silakan masuk dengan Google atau kata sandi Anda."
          )
          setMode("login")
          return
        }

        if (data.session && data.user) {
          const authUser = mapSupabaseUserToAuthUser(data.user)
          toast.success(`Akun ${authUser.name} berhasil dibuat.`)
          onLoginSuccess(authUser)
          return
        }

        setInfoMessage(
          "Pendaftaran berhasil! Silakan cek kotak masuk email Anda untuk konfirmasi sebelum masuk."
        )
        toast.success("Pendaftaran berhasil! Cek email Anda untuk konfirmasi.")
        setMode("login")
        return
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: trimmedPassword,
      })

      if (error) {
        toast.error(translateSupabaseAuthError(error.message))
        return
      }

      if (!data.user) {
        toast.error("Gagal memuat data pengguna dari Supabase.")
        return
      }

      const authUser = mapSupabaseUserToAuthUser(data.user)
      toast.success(`Selamat datang kembali, ${authUser.name}!`)
      onLoginSuccess(authUser)
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Terjadi kesalahan koneksi ke server."
      toast.error(translateSupabaseAuthError(msg))
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogleLogin = async () => {
    if (submitting) return
    if (!isSupabaseConfigured()) {
      toast.error("Konfigurasi Supabase belum tersedia.")
      return
    }
    setInfoMessage(null)
    setSubmitting(true)
    try {
      const androidSignIn = window.TiczyAndroid?.signInWithGoogle
      const googleWebClientId = (
        import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID as string | undefined
      )?.trim()

      if (androidSignIn) {
        if (!googleWebClientId) {
          toast.error(
            "VITE_GOOGLE_WEB_CLIENT_ID belum diatur untuk login akun Google perangkat."
          )
          setSubmitting(false)
          return
        }

        const { rawNonce, hashedNonce } = await createGoogleNonce()
        const nativeRes = await requestAndroidGoogleIdToken(
          googleWebClientId,
          hashedNonce
        )

        if (!nativeRes.idToken) {
          if (nativeRes.code !== "cancelled") {
            toast.error(
              nativeRes.error ??
                "Gagal memilih akun Google dari perangkat Android."
            )
          }
          setSubmitting(false)
          return
        }

        const { data, error } = await supabase.auth.signInWithIdToken({
          provider: "google",
          token: nativeRes.idToken,
          ...(rawNonce ? { nonce: rawNonce } : {}),
        })

        if (error) {
          toast.error(translateSupabaseAuthError(error.message))
          setSubmitting(false)
          return
        }

        if (!data.user) {
          toast.error("Gagal memuat data pengguna dari Supabase.")
          setSubmitting(false)
          return
        }

        const authUser = mapSupabaseUserToAuthUser(data.user)
        toast.success(`Selamat datang, ${authUser.name}!`)
        onLoginSuccess(authUser)
        setSubmitting(false)
        return
      }

      if (isTauriRuntime()) {
        const redirectUrl = await invoke<string>("start_oauth_loopback")
        let resolveCallback: ((p: DesktopOAuthCallbackPayload) => void) | null =
          null
        let rejectCallback: ((err: Error) => void) | null = null

        const callbackPromise = new Promise<DesktopOAuthCallbackPayload>(
          (resolve, reject) => {
            resolveCallback = resolve
            rejectCallback = reject
          }
        )

        const unlisten = await listen<DesktopOAuthCallbackPayload>(
          "ticzy-oauth-callback",
          (event) => {
            resolveCallback?.(event.payload)
          }
        )

        const timeout = window.setTimeout(() => {
          rejectCallback?.(
            new Error("Waktu login Google habis. Silakan coba lagi.")
          )
        }, 180_000)

        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: redirectUrl,
            skipBrowserRedirect: true,
            queryParams: {
              prompt: "select_account",
            },
          },
        })

        if (error || !data?.url) {
          window.clearTimeout(timeout)
          unlisten()
          toast.error(
            translateSupabaseAuthError(
              error?.message ?? "Gagal membuat tautan login Google."
            )
          )
          setSubmitting(false)
          return
        }

        await openUrl(data.url)
        toast.info("Silakan pilih akun Google Anda di browser (Chrome/Edge).")

        let payload: DesktopOAuthCallbackPayload
        try {
          payload = await callbackPromise
        } finally {
          window.clearTimeout(timeout)
          unlisten()
        }
        const queryParams = new URLSearchParams(payload.query)
        const hashParams = new URLSearchParams(payload.hash.replace(/^#/, ""))

        const errDesc =
          queryParams.get("error_description") ??
          queryParams.get("error") ??
          hashParams.get("error_description") ??
          hashParams.get("error")
        if (errDesc) {
          toast.error(translateSupabaseAuthError(errDesc))
          setSubmitting(false)
          return
        }

        const code = queryParams.get("code")
        const accessToken = hashParams.get("access_token")
        const refreshToken = hashParams.get("refresh_token")

        let sessionUser = null
        if (code) {
          const { data: exData, error: exErr } =
            await supabase.auth.exchangeCodeForSession(code)
          if (exErr) {
            toast.error(translateSupabaseAuthError(exErr.message))
            setSubmitting(false)
            return
          }
          sessionUser = exData.user
        } else if (accessToken && refreshToken) {
          const { data: sessData, error: sessErr } =
            await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            })
          if (sessErr) {
            toast.error(translateSupabaseAuthError(sessErr.message))
            setSubmitting(false)
            return
          }
          sessionUser = sessData.user
        } else {
          toast.error("Token login Google tidak ditemukan pada callback.")
          setSubmitting(false)
          return
        }

        if (!sessionUser) {
          toast.error("Gagal memuat data pengguna dari Supabase.")
          setSubmitting(false)
          return
        }

        const authUser = mapSupabaseUserToAuthUser(sessionUser)
        toast.success(`Selamat datang, ${authUser.name}!`)
        onLoginSuccess(authUser)
        setSubmitting(false)
        return
      }

      const { error } = await supabase.auth.signInWithOAuth({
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
        setSubmitting(false)
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Gagal membuka login Google."
      toast.error(translateSupabaseAuthError(msg))
      setSubmitting(false)
    }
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
              {infoMessage && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                  {infoMessage}
                </div>
              )}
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
                disabled={submitting}
                className="mt-1 h-11 w-full rounded-full font-semibold"
              >
                {submitting ? (
                  <span>Memproses...</span>
                ) : mode === "login" ? (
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

            {/* Sign in with Google */}
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={handleGoogleLogin}
              className="h-11 w-full rounded-full font-semibold"
            >
              <GoogleIcon className="size-4" />
              <span>Masuk dengan Google</span>
            </Button>

            {/* Sign in as Guest */}
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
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
