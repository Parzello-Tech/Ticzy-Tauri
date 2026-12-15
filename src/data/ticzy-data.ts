export type AccountId = string
export interface AccountBook {
  id: AccountId
  label: string
}
export type PeriodId =
  | "hari-ini"
  | "sep-26"
  | "okt-26"
  | "nov-26"
  | "des-26"
  | "semua"
export type TransactionType = "income" | "expense"

export const TODAY_ISO = "2026-12-15"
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
  periodId: Exclude<PeriodId, "semua">
  accountId: AccountId
  synced: boolean
}

export const ACCOUNTS: AccountBook[] = [
  { id: "pribadi", label: "PRIBADI" },
  { id: "bisnis", label: "BISNIS" },
  { id: "tabungan", label: "TABUNGAN" },
]

export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: "hari-ini", label: "HARI INI" },
  { id: "sep-26", label: "SEP 26" },
  { id: "okt-26", label: "OKT 26" },
  { id: "nov-26", label: "NOV 26" },
  { id: "des-26", label: "DES 26" },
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "pribadi",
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
    accountId: "bisnis",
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
    accountId: "tabungan",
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
