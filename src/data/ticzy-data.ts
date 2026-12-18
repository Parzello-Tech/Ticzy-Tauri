export type BookIconKey =
  | "wallet"
  | "briefcase"
  | "home"
  | "plane"
  | "cart"
  | "gift"
  | "heart"
  | "star"

export const BOOK_COLORS: { id: number; hex: string; label: string }[] = [
  { id: 1, hex: "#1E88E5", label: "Biru" },
  { id: 2, hex: "#43A047", label: "Hijau" },
  { id: 3, hex: "#E53935", label: "Merah" },
  { id: 4, hex: "#FB8C00", label: "Oranye" },
  { id: 5, hex: "#8E24AA", label: "Ungu" },
  { id: 6, hex: "#6D4C41", label: "Cokelat" },
  { id: 7, hex: "#546E7A", label: "Abu-abu" },
  { id: 8, hex: "#D81B60", label: "Pink" },
]

export const BOOK_ICON_KEYS: BookIconKey[] = [
  "wallet",
  "briefcase",
  "home",
  "plane",
  "cart",
  "gift",
  "heart",
  "star",
]

export type AccountId = string
export interface AccountBook {
  id: AccountId
  label: string
  description?: string
  color?: string
  icon?: BookIconKey
  isDefault?: boolean
}
export type PeriodId = string
export type TransactionType = "income" | "expense"

export function formatLocalDateIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export function getLocalTodayIso(): string {
  return formatLocalDateIso(new Date())
}

export function getLocalYesterdayIso(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return formatLocalDateIso(d)
}

export const TODAY_ISO = getLocalTodayIso()
export const CURRENT_MONTH_ID = TODAY_ISO.slice(0, 7)
export type CategoryKey =
  | "food_beverage"
  | "cafe_resto"
  | "transportation"
  | "laundry_cleaning"
  | "utilities_bills"
  | "subscription_entertainment"
  | "personal_care_beauty"
  | "vape_smoking"
  | "shopping_misc"
  | "educational_professional"
  | "loans_transfers"
  | "gift_social"
  | "electronics_technology"
  | "clothing_accessories"
  | "sports"
  | "movie_film"
  | "event"
  | "salary"
  | "other"

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  food_beverage: "Makanan & Minuman",
  cafe_resto: "Cafe/Resto",
  transportation: "Transportasi",
  laundry_cleaning: "Laundry & Kebersihan",
  utilities_bills: "Tagihan & Utilitas",
  subscription_entertainment: "Langganan & Hiburan",
  personal_care_beauty: "Perawatan Diri & Kecantikan",
  vape_smoking: "Vape & Rokok",
  shopping_misc: "Belanja & Lainnya",
  educational_professional: "Pendidikan & Profesional",
  loans_transfers: "Pinjaman & Transfer",
  gift_social: "Hadiah & Sosial",
  electronics_technology: "Elektronik & Teknologi",
  clothing_accessories: "Pakaian & Aksesori",
  sports: "Olahraga",
  movie_film: "Movie/Film",
  event: "Event",
  salary: "Gaji",
  other: "Lainnya",
}

export const CATEGORY_BAR_COLORS: Record<CategoryKey, string> = {
  food_beverage: "bg-orange-500",
  cafe_resto: "bg-amber-700",
  transportation: "bg-sky-500",
  laundry_cleaning: "bg-cyan-500",
  utilities_bills: "bg-yellow-500",
  subscription_entertainment: "bg-indigo-500",
  personal_care_beauty: "bg-emerald-500",
  vape_smoking: "bg-zinc-500",
  shopping_misc: "bg-violet-500",
  educational_professional: "bg-blue-600",
  loans_transfers: "bg-teal-500",
  gift_social: "bg-pink-500",
  electronics_technology: "bg-indigo-600",
  clothing_accessories: "bg-fuchsia-500",
  sports: "bg-gray-500",
  movie_film: "bg-rose-500",
  event: "bg-purple-500",
  salary: "bg-emerald-600",
  other: "bg-slate-400",
}

export const ALL_CATEGORIES: { id: CategoryKey; label: string }[] = (
  Object.keys(CATEGORY_LABELS) as CategoryKey[]
).map((id) => ({ id, label: CATEGORY_LABELS[id] }))

export interface TiczyTransaction {
  id: string
  title: string
  amount: number
  type: TransactionType
  category: CategoryKey
  dateIso: string // YYYY-MM-DD
  dateLabel: string // e.g. "14 Des 2026"
  groupLabel: string // e.g. "KEMARIN", "MIN, 13 DES"
  periodId: string
  accountId: AccountId
  synced: boolean
}

export const DEFAULT_BOOK_ID = "00000000-0000-4000-8000-000000000001"

export function generateBookUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === "x" ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export const ACCOUNTS: AccountBook[] = [
  {
    id: DEFAULT_BOOK_ID,
    label: "Pribadi",
    description: "Buku keuangan pribadi default",
    color: "#1E88E5",
    icon: "wallet",
    isDefault: true,
  },
]

export const STATIC_PERIODS: { id: PeriodId; label: string }[] = [
  { id: "hari-ini", label: "HARI INI" },
  { id: "semua", label: "SEMUA" },
]

export const INITIAL_TRANSACTIONS: TiczyTransaction[] = []

export function formatRupiah(amount: number, showSign = false): string {
  const absFormatted = new Intl.NumberFormat("id-ID").format(Math.abs(amount))
  if (amount < 0) {
    return `-Rp ${absFormatted}`
  }
  if (showSign && amount > 0) {
    return `+Rp ${absFormatted}`
  }
  return `Rp ${absFormatted}`
}

const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
]
const DAY_SHORT_ID = ["MIN", "SEN", "SEL", "RAB", "KAM", "JUM", "SAB"]

export function formatTransactionDateMeta(isoDate: string): {
  dateLabel: string
  groupLabel: string
  periodId: string
} {
  const [y, m, d] = isoDate.split("-").map(Number)
  const dateObj = new Date(y || 2026, (m || 1) - 1, d || 1)
  const monthName = MONTH_SHORT_ID[dateObj.getMonth()] ?? "Des"
  const dayName = DAY_SHORT_ID[dateObj.getDay()] ?? "SEN"

  const dateLabel = `${dateObj.getDate()} ${monthName} ${dateObj.getFullYear()}`
  let groupLabel = `${dayName}, ${dateObj.getDate()} ${monthName.toUpperCase()}`
  if (isoDate === getLocalTodayIso()) groupLabel = "HARI INI"
  else if (isoDate === getLocalYesterdayIso()) groupLabel = "KEMARIN"

  const periodId = `${y}-${String(m).padStart(2, "0")}`

  return { dateLabel, groupLabel, periodId }
}

export function formatPeriodLabel(periodId: PeriodId): string {
  if (periodId === "semua") return "SEMUA"
  const [y, m] = periodId.split("-").map(Number)
  if (!y || !m) return periodId.toUpperCase()
  const monthName = (MONTH_SHORT_ID[m - 1] ?? "DES").toUpperCase()
  const shortYear = String(y).slice(-2)
  return `${monthName} ${shortYear}`
}

export function getAvailableMonthPeriods(
  transactions: TiczyTransaction[],
  accountId: AccountId
): { id: string; label: string }[] {
  const monthSet = new Set<string>([CURRENT_MONTH_ID])
  for (const tx of transactions) {
    if (tx.accountId === accountId && tx.dateIso.length >= 7) {
      monthSet.add(tx.dateIso.slice(0, 7))
    }
  }
  return Array.from(monthSet)
    .sort((a, b) => a.localeCompare(b))
    .map((id) => ({ id, label: formatPeriodLabel(id) }))
}

const VALID_CATEGORY_SET = new Set<string>(Object.keys(CATEGORY_LABELS))

export function mapBackupCategory(
  rawCategory: string | undefined,
  type: TransactionType
): CategoryKey {
  if (rawCategory && VALID_CATEGORY_SET.has(rawCategory)) {
    return rawCategory as CategoryKey
  }
  switch (rawCategory) {
    case "gym":
      return "personal_care_beauty"
    case "coffee":
      return "cafe_resto"
    case "food":
      return "food_beverage"
    case "transport":
      return "transportation"
    case "bills":
      return "utilities_bills"
    case "shopping":
      return "shopping_misc"
    default:
      return type === "income" ? "salary" : "other"
  }
}

export function toBackupCategory(category: CategoryKey): string {
  return VALID_CATEGORY_SET.has(category) ? category : "other"
}

export interface BackupTransactionItem {
  id?: string | number | null
  user_id?: string | number | null
  transaction_date?: string
  description?: string
  amount?: number
  type?: string
  category?: string
  book_id?: string
  // Also support internal format
  title?: string
  dateIso?: string
  accountId?: string
}

export function parseBackupTransactions(
  rawItems: BackupTransactionItem[],
  availableBookIds: Set<string>
): TiczyTransaction[] {
  return rawItems.map((item, idx) => {
    const rawType: TransactionType =
      item.type === "income" ? "income" : "expense"

    const dateIso =
      item.dateIso ??
      (typeof item.transaction_date === "string"
        ? item.transaction_date.slice(0, 10)
        : TODAY_ISO)

    const { dateLabel, groupLabel, periodId } =
      formatTransactionDateMeta(dateIso)

    const rawBook = item.accountId ?? item.book_id ?? DEFAULT_BOOK_ID
    const accountId =
      rawBook === "default" || rawBook === "pribadi"
        ? DEFAULT_BOOK_ID
        : availableBookIds.has(rawBook)
          ? rawBook
          : DEFAULT_BOOK_ID

    const rawId =
      item.id !== null && item.id !== undefined ? String(item.id).trim() : ""
    const generatedId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `imp-${Date.now()}-${idx}-${dateIso}`

    return {
      id: rawId || generatedId,
      title: (item.title ?? item.description ?? "Transaksi").trim(),
      amount: Math.abs(Number(item.amount) || 0),
      type: rawType,
      category: mapBackupCategory(item.category, rawType),
      dateIso,
      dateLabel,
      groupLabel,
      periodId,
      accountId,
      synced: false,
    }
  })
}

export function serializeBackupTransactions(
  transactions: TiczyTransaction[]
): BackupTransactionItem[] {
  return transactions.map((tx) => ({
    id: tx.id,
    user_id: null,
    transaction_date: `${tx.dateIso}T00:00:00.000`,
    description: tx.title,
    amount: tx.amount,
    type: tx.type,
    category: toBackupCategory(tx.category),
    book_id: tx.accountId,
  }))
}
