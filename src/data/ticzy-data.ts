export type AccountId = string
export interface AccountBook {
  id: AccountId
  label: string
  isDefault?: boolean
}
export type PeriodId = string
export type TransactionType = "income" | "expense"

function getLocalTodayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, "0")
  const d = String(now.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

export const TODAY_ISO = getLocalTodayIso()
export const CURRENT_MONTH_ID = TODAY_ISO.slice(0, 7)
export type CategoryKey =
  | "gym"
  | "coffee"
  | "food"
  | "transport"
  | "shopping"
  | "bills"
  | "salary"
  | "other"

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
export const BISNIS_BOOK_ID = "00000000-0000-4000-8000-000000000002"
export const TABUNGAN_BOOK_ID = "00000000-0000-4000-8000-000000000003"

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
  { id: DEFAULT_BOOK_ID, label: "PRIBADI", isDefault: true },
  { id: BISNIS_BOOK_ID, label: "BISNIS" },
  { id: TABUNGAN_BOOK_ID, label: "TABUNGAN" },
]

export const STATIC_PERIODS: { id: PeriodId; label: string }[] = [
  { id: "hari-ini", label: "HARI INI" },
  { id: "semua", label: "SEMUA" },
]

export const INITIAL_TRANSACTIONS: TiczyTransaction[] = [
  // DES 26 - PRIBADI (16 items, total expense = Rp 273.000, income = Rp 0)
  {
    id: "tx-des-1",
    title: "Gym",
    amount: 11000,
    type: "expense",
    category: "gym",
    dateIso: "2026-12-14",
    dateLabel: "14 Des 2026",
    groupLabel: "KEMARIN",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-2",
    title: "Kopken Aren Latte",
    amount: 22500,
    type: "expense",
    category: "coffee",
    dateIso: "2026-12-13",
    dateLabel: "13 Des 2026",
    groupLabel: "MIN, 13 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-3",
    title: "Makan Siang Warteg",
    amount: 18000,
    type: "expense",
    category: "food",
    dateIso: "2026-12-12",
    dateLabel: "12 Des 2026",
    groupLabel: "SAB, 12 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-4",
    title: "Parkir & Tol",
    amount: 12000,
    type: "expense",
    category: "transport",
    dateIso: "2026-12-12",
    dateLabel: "12 Des 2026",
    groupLabel: "SAB, 12 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-5",
    title: "Bensin Pertalite",
    amount: 25000,
    type: "expense",
    category: "transport",
    dateIso: "2026-12-11",
    dateLabel: "11 Des 2026",
    groupLabel: "JUM, 11 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-6",
    title: "Es Teh & Gorengan",
    amount: 10000,
    type: "expense",
    category: "food",
    dateIso: "2026-12-11",
    dateLabel: "11 Des 2026",
    groupLabel: "JUM, 11 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-7",
    title: "Paket Data Bulanan",
    amount: 35000,
    type: "expense",
    category: "bills",
    dateIso: "2026-12-10",
    dateLabel: "10 Des 2026",
    groupLabel: "KAM, 10 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-8",
    title: "Laundry Kiloan",
    amount: 16000,
    type: "expense",
    category: "other",
    dateIso: "2026-12-09",
    dateLabel: "9 Des 2026",
    groupLabel: "RAB, 9 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-9",
    title: "Nasi Padang",
    amount: 24000,
    type: "expense",
    category: "food",
    dateIso: "2026-12-08",
    dateLabel: "8 Des 2026",
    groupLabel: "SEL, 8 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-10",
    title: "Kopi Susu Gula Aren",
    amount: 18000,
    type: "expense",
    category: "coffee",
    dateIso: "2026-12-07",
    dateLabel: "7 Des 2026",
    groupLabel: "SEN, 7 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-11",
    title: "Air Galon & Isi Ulang",
    amount: 7000,
    type: "expense",
    category: "bills",
    dateIso: "2026-12-06",
    dateLabel: "6 Des 2026",
    groupLabel: "MIN, 6 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-12",
    title: "Gojek ke Kantor",
    amount: 15000,
    type: "expense",
    category: "transport",
    dateIso: "2026-12-05",
    dateLabel: "5 Des 2026",
    groupLabel: "SAB, 5 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-13",
    title: "Minimarket Snack",
    amount: 14500,
    type: "expense",
    category: "shopping",
    dateIso: "2026-12-04",
    dateLabel: "4 Des 2026",
    groupLabel: "JUM, 4 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-14",
    title: "Mie Ayam Bakso",
    amount: 17000,
    type: "expense",
    category: "food",
    dateIso: "2026-12-03",
    dateLabel: "3 Des 2026",
    groupLabel: "KAM, 3 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-15",
    title: "Parkir Mall",
    amount: 8000,
    type: "expense",
    category: "transport",
    dateIso: "2026-12-02",
    dateLabel: "2 Des 2026",
    groupLabel: "RAB, 2 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-des-16",
    title: "Sarapan Bubur Ayam",
    amount: 20000,
    type: "expense",
    category: "food",
    dateIso: "2026-12-01",
    dateLabel: "1 Des 2026",
    groupLabel: "SEL, 1 DES",
    periodId: "des-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },

  // NOV 26 - PRIBADI
  {
    id: "tx-nov-1",
    title: "Gaji Bulanan",
    amount: 6500000,
    type: "income",
    category: "salary",
    dateIso: "2026-11-25",
    dateLabel: "25 Nov 2026",
    groupLabel: "RAB, 25 NOV",
    periodId: "nov-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-nov-2",
    title: "Listrik & Internet",
    amount: 450000,
    type: "expense",
    category: "bills",
    dateIso: "2026-11-20",
    dateLabel: "20 Nov 2026",
    groupLabel: "JUM, 20 NOV",
    periodId: "nov-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-nov-3",
    title: "Gym",
    amount: 11000,
    type: "expense",
    category: "gym",
    dateIso: "2026-11-30",
    dateLabel: "30 Nov 2026",
    groupLabel: "SEN, 30 NOV",
    periodId: "nov-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-nov-4",
    title: "Gym",
    amount: 11000,
    type: "expense",
    category: "gym",
    dateIso: "2026-11-28",
    dateLabel: "28 Nov 2026",
    groupLabel: "SAB, 28 NOV",
    periodId: "nov-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },

  // OKT 26 - PRIBADI
  {
    id: "tx-okt-1",
    title: "Gaji Bulanan",
    amount: 6500000,
    type: "income",
    category: "salary",
    dateIso: "2026-10-25",
    dateLabel: "25 Okt 2026",
    groupLabel: "MIN, 25 OKT",
    periodId: "okt-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-okt-2",
    title: "Gym",
    amount: 11000,
    type: "expense",
    category: "gym",
    dateIso: "2026-10-18",
    dateLabel: "18 Okt 2026",
    groupLabel: "MIN, 18 OKT",
    periodId: "okt-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },

  // SEP 26 - PRIBADI
  {
    id: "tx-sep-1",
    title: "Gaji Bulanan",
    amount: 6200000,
    type: "income",
    category: "salary",
    dateIso: "2026-09-25",
    dateLabel: "25 Sep 2026",
    groupLabel: "JUM, 25 SEP",
    periodId: "sep-26",
    accountId: DEFAULT_BOOK_ID,
    synced: true,
  },

  // BISNIS & TABUNGAN sample
  {
    id: "tx-bis-1",
    title: "Pembayaran Klien Desain",
    amount: 3250000,
    type: "income",
    category: "salary",
    dateIso: "2026-12-10",
    dateLabel: "10 Des 2026",
    groupLabel: "KAM, 10 DES",
    periodId: "des-26",
    accountId: BISNIS_BOOK_ID,
    synced: true,
  },
  {
    id: "tx-tab-1",
    title: "Setoran Dana Darurat",
    amount: 1500000,
    type: "income",
    category: "salary",
    dateIso: "2026-12-05",
    dateLabel: "5 Des 2026",
    groupLabel: "SAB, 5 DES",
    periodId: "des-26",
    accountId: TABUNGAN_BOOK_ID,
    synced: true,
  },
]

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
  if (isoDate === TODAY_ISO) groupLabel = "HARI INI"
  else if (isoDate === "2026-12-14") groupLabel = "KEMARIN"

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
  const monthSet = new Set<string>()
  for (const tx of transactions) {
    if (tx.accountId === accountId && tx.dateIso.length >= 7) {
      monthSet.add(tx.dateIso.slice(0, 7))
    }
  }
  return Array.from(monthSet)
    .sort((a, b) => a.localeCompare(b))
    .map((id) => ({ id, label: formatPeriodLabel(id) }))
}

export function mapBackupCategory(
  rawCategory: string | undefined,
  type: TransactionType
): CategoryKey {
  if (type === "income") return "salary"
  switch (rawCategory) {
    case "personal_care_beauty":
    case "gym":
      return "gym"
    case "cafe_resto":
    case "coffee":
      return "coffee"
    case "food_beverage":
    case "food":
      return "food"
    case "transportation":
    case "transport":
      return "transport"
    case "utilities_bills":
    case "subscription_entertainment":
    case "bills":
      return "bills"
    case "shopping_misc":
    case "clothing_accessories":
    case "electronics_technology":
    case "shopping":
      return "shopping"
    case "salary":
      return "salary"
    default:
      return "other"
  }
}

export function toBackupCategory(category: CategoryKey): string {
  switch (category) {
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
    case "salary":
      return "salary"
    default:
      return "other"
  }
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

    return {
      id:
        item.id !== null && item.id !== undefined
          ? String(item.id)
          : `imp-${idx}-${dateIso}`,
      title: (item.title ?? item.description ?? "Transaksi").trim(),
      amount: Math.abs(Number(item.amount) || 0),
      type: rawType,
      category: mapBackupCategory(item.category, rawType),
      dateIso,
      dateLabel,
      groupLabel,
      periodId,
      accountId,
      synced: true,
    }
  })
}

export function serializeBackupTransactions(
  transactions: TiczyTransaction[]
): BackupTransactionItem[] {
  return transactions.map((tx) => ({
    id: null,
    user_id: null,
    transaction_date: `${tx.dateIso}T00:00:00.000`,
    description: tx.title,
    amount: tx.amount,
    type: tx.type,
    category: toBackupCategory(tx.category),
    book_id: tx.accountId,
  }))
}
