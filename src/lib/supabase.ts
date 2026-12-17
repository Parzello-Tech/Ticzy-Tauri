import { createClient, type User } from "@supabase/supabase-js"

import type { Database } from "@/types/supabase"

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? ""
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY ??
  ""

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseKey)
}

export const supabase = createClient<Database>(
  supabaseUrl || "https://placeholder.supabase.co",
  supabaseKey || "placeholder-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
)

export interface AppAuthUser {
  id: string
  name: string
  email: string
  isGuest: boolean
  providers?: string[]
}

export function mapSupabaseUserToAuthUser(user: User): AppAuthUser {
  const metaName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" &&
      user.user_metadata.name.trim()) ||
    ""

  const email = user.email ?? ""
  const fallbackName = email ? email.split("@")[0] : "Pengguna"
  const providers = Array.isArray(user.identities)
    ? Array.from(new Set(user.identities.map((i) => i.provider)))
    : []

  return {
    id: user.id,
    name: metaName || fallbackName,
    email,
    isGuest: false,
    providers,
  }
}

export function translateSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase()
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah. Jika biasa masuk dengan Google, silakan masuk lewat Google terlebih dahulu."
  }
  if (lower.includes("email not confirmed")) {
    return "Email belum dikonfirmasi. Silakan cek kotak masuk email Anda."
  }
  if (lower.includes("user already registered")) {
    return "Email sudah terdaftar. Silakan masuk."
  }
  if (lower.includes("password should be at least")) {
    return "Kata sandi minimal 6 karakter."
  }
  if (lower.includes("unable to validate email address")) {
    return "Format alamat email tidak valid."
  }
  if (lower.includes("manual linking is disabled")) {
    return "Penautan akun manual belum diaktifkan di Supabase Dashboard (Authentication > Settings > Enable Manual Linking)."
  }
  if (lower.includes("identity is already linked")) {
    return "Akun Google tersebut sudah terhubung ke akun lain."
  }
  if (lower.includes("provider is not enabled")) {
    return "Provider Google belum diaktifkan di Supabase Dashboard (Authentication > Providers)."
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi."
  }
  return message
}
