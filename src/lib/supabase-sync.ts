import {
  ACCOUNTS,
  BOOK_COLORS,
  DEFAULT_BOOK_ID,
  formatTransactionDateMeta,
  generateBookUuid,
  mapBackupCategory,
  toBackupCategory,
  type AccountBook,
  type BookIconKey,
  type TiczyTransaction,
  type TransactionType,
} from "@/data/ticzy-data"
import { isSupabaseConfigured, supabase } from "@/lib/supabase"
import type { Tables, TablesInsert } from "@/types/supabase"

type CloudBookRow = Tables<"books">
type CloudTransactionRow = Tables<"transactions">

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function ensureUuid(id: string): string {
  return UUID_REGEX.test(id) ? id : generateBookUuid()
}

function colorHexToInt(hex: string | undefined): number {
  const clean = (hex ?? "#1E88E5").replace("#", "")
  const parsed = parseInt(clean, 16)
  return Number.isNaN(parsed) ? 21345 : parsed
}

function intToColorHex(val: number | null | undefined): string {
  if (!val || val === 21345) return BOOK_COLORS[0].hex
  return `#${val.toString(16).padStart(6, "0").toUpperCase()}`
}

function mapCloudBookToAccountBook(row: CloudBookRow): AccountBook {
  return {
    id: row.id,
    label: row.name,
    description: row.description ?? undefined,
    color: intToColorHex(row.color),
    icon: (row.icon as BookIconKey) || "wallet",
    isDefault: Boolean(row.is_default),
  }
}

function mapCloudTxToTiczyTransaction(
  row: CloudTransactionRow,
  fallbackBookId: string,
  validBookIds: Set<string>
): TiczyTransaction {
  const dateIso = String(row.transaction_date).slice(0, 10)
  const { dateLabel, groupLabel, periodId } =
    formatTransactionDateMeta(dateIso)
  const type: TransactionType = row.type === "income" ? "income" : "expense"
  const resolvedBookId =
    row.book_id && validBookIds.has(row.book_id)
      ? row.book_id
      : fallbackBookId

  return {
    id: row.id,
    title: row.description ?? "Transaksi",
    amount: Number(row.amount) || 0,
    type,
    category: mapBackupCategory(row.category, type),
    dateIso,
    dateLabel,
    groupLabel,
    periodId,
    accountId: resolvedBookId,
    synced: true,
  }
}

function sortTransactionsDesc(items: TiczyTransaction[]): TiczyTransaction[] {
  return [...items].sort((a, b) => b.dateIso.localeCompare(a.dateIso))
}

export function hasMeaningfulGuestData(
  books: AccountBook[],
  transactions: TiczyTransaction[]
): boolean {
  if (transactions.length > 0) return true
  if (books.length > 1) return true
  const first = books[0]
  const defaultBook = ACCOUNTS[0]
  if (!first || !defaultBook) return false
  return (
    first.label.trim() !== defaultBook.label ||
    (first.description ?? "") !== (defaultBook.description ?? "") ||
    (first.color ?? "#1E88E5").toUpperCase() !==
      (defaultBook.color ?? "#1E88E5").toUpperCase() ||
    (first.icon ?? "wallet") !== (defaultBook.icon ?? "wallet")
  )
}

export interface CloudAccountStatus {
  cloudBookCount: number
  cloudTransactionCount: number
}

export async function inspectCloudAccountStatus(
  userId: string
): Promise<CloudAccountStatus> {
  if (!isSupabaseConfigured()) {
    return { cloudBookCount: 0, cloudTransactionCount: 0 }
  }

  const [booksRes, txRes] = await Promise.all([
    supabase
      .from("books")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .or("is_deleted.is.null,is_deleted.eq.false"),
    supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .or("is_deleted.is.null,is_deleted.eq.false"),
  ])

  if (booksRes.error) throw booksRes.error
  if (txRes.error) throw txRes.error

  return {
    cloudBookCount: booksRes.count ?? 0,
    cloudTransactionCount: txRes.count ?? 0,
  }
}

async function fetchAllCloudBooks(userId: string): Promise<CloudBookRow[]> {
  const { data, error } = await supabase
    .from("books")
    .select("*")
    .eq("user_id", userId)
    .or("is_deleted.is.null,is_deleted.eq.false")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true })

  if (error) throw error
  return data ?? []
}

async function fetchAllCloudTransactions(
  userId: string
): Promise<CloudTransactionRow[]> {
  const pageSize = 1000
  let from = 0
  const allRows: CloudTransactionRow[] = []

  while (true) {
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .or("is_deleted.is.null,is_deleted.eq.false")
      .order("transaction_date", { ascending: false })
      .range(from, from + pageSize - 1)

    if (error) throw error
    if (!data || data.length === 0) break

    allRows.push(...data)
    if (data.length < pageSize) break
    from += pageSize
  }

  return allRows
}

async function upsertBooksToCloud(
  userId: string,
  books: AccountBook[]
): Promise<void> {
  if (books.length === 0) return
  const payload: TablesInsert<"books">[] = books.map((b) => ({
    id: b.id,
    user_id: userId,
    name: b.label,
    description: b.description ?? null,
    color: colorHexToInt(b.color),
    icon: b.icon ?? "wallet",
    is_default: Boolean(b.isDefault),
    is_deleted: false,
  }))

  const { error } = await supabase.from("books").upsert(payload, {
    onConflict: "id",
  })
  if (error) throw error
}

async function upsertTransactionsToCloud(
  userId: string,
  transactions: TiczyTransaction[]
): Promise<void> {
  if (transactions.length === 0) return
  const chunkSize = 500

  for (let i = 0; i < transactions.length; i += chunkSize) {
    const batch = transactions.slice(i, i + chunkSize)
    const payload: TablesInsert<"transactions">[] = batch.map((tx) => ({
      id: tx.id,
      user_id: userId,
      book_id: tx.accountId,
      transaction_date: tx.dateIso,
      description: tx.title,
      amount: tx.amount,
      type: tx.type,
      category: toBackupCategory(tx.category),
      is_deleted: false,
    }))

    const { error } = await supabase.from("transactions").upsert(payload, {
      onConflict: "id",
    })
    if (error) throw error
  }
}

export interface SyncResult {
  books: AccountBook[]
  transactions: TiczyTransaction[]
  pushedBooksCount: number
  pushedTxCount: number
  pulledTxCount: number
}

export async function syncMergeGuestAndCloud({
  userId,
  localBooks,
  localTransactions,
}: {
  userId: string
  localBooks: AccountBook[]
  localTransactions: TiczyTransaction[]
}): Promise<SyncResult> {
  const [cloudBookRows, cloudTxRows] = await Promise.all([
    fetchAllCloudBooks(userId),
    fetchAllCloudTransactions(userId),
  ])

  const mergedBooks: AccountBook[] = cloudBookRows.map(
    mapCloudBookToAccountBook
  )
  const booksToPush: AccountBook[] = []
  const bookIdMap = new Map<string, string>()

  const existingDefaultBook =
    mergedBooks.find((b) => b.isDefault) ?? mergedBooks[0] ?? null

  for (const localBook of localBooks) {
    const isLocalDefault =
      localBook.isDefault || localBook.id === DEFAULT_BOOK_ID

    if (isLocalDefault && existingDefaultBook) {
      bookIdMap.set(localBook.id, existingDefaultBook.id)
      continue
    }

    const matchedById = mergedBooks.find((b) => b.id === localBook.id)
    if (matchedById) {
      bookIdMap.set(localBook.id, matchedById.id)
      continue
    }

    const matchedByName = mergedBooks.find(
      (b) =>
        b.label.trim().toLowerCase() === localBook.label.trim().toLowerCase()
    )
    if (matchedByName) {
      bookIdMap.set(localBook.id, matchedByName.id)
      continue
    }

    // Generate a unique UUID for DEFAULT_BOOK_ID so it never collides across users
    const targetId =
      localBook.id === DEFAULT_BOOK_ID
        ? generateBookUuid()
        : ensureUuid(localBook.id)

    const newCloudBook: AccountBook = {
      ...localBook,
      id: targetId,
      isDefault: isLocalDefault && !existingDefaultBook,
    }
    bookIdMap.set(localBook.id, targetId)
    mergedBooks.push(newCloudBook)
    booksToPush.push(newCloudBook)
  }

  if (mergedBooks.length === 0) {
    const createdDefault: AccountBook = {
      ...ACCOUNTS[0],
      id: generateBookUuid(),
      isDefault: true,
    }
    mergedBooks.push(createdDefault)
    booksToPush.push(createdDefault)
  }

  const resolvedDefaultBookId =
    mergedBooks.find((b) => b.isDefault)?.id ?? mergedBooks[0].id
  const validBookIds = new Set(mergedBooks.map((b) => b.id))

  const txMap = new Map<string, TiczyTransaction>()
  for (const row of cloudTxRows) {
    const mapped = mapCloudTxToTiczyTransaction(
      row,
      resolvedDefaultBookId,
      validBookIds
    )
    txMap.set(mapped.id, mapped)
  }

  const txToPush: TiczyTransaction[] = []
  for (const localTx of localTransactions) {
    const txId = ensureUuid(localTx.id)
    const mappedBookId =
      bookIdMap.get(localTx.accountId) ??
      (validBookIds.has(localTx.accountId)
        ? localTx.accountId
        : resolvedDefaultBookId)

    const normalizedTx: TiczyTransaction = {
      ...localTx,
      id: txId,
      accountId: mappedBookId,
      synced: true,
    }

    if (!txMap.has(txId) || !localTx.synced) {
      txMap.set(txId, normalizedTx)
      txToPush.push(normalizedTx)
    }
  }

  await upsertBooksToCloud(userId, booksToPush)
  await upsertTransactionsToCloud(userId, txToPush)

  return {
    books: mergedBooks,
    transactions: sortTransactionsDesc(Array.from(txMap.values())),
    pushedBooksCount: booksToPush.length,
    pushedTxCount: txToPush.length,
    pulledTxCount: cloudTxRows.length,
  }
}

export async function syncUseCloudOnly(userId: string): Promise<SyncResult> {
  const [cloudBookRows, cloudTxRows] = await Promise.all([
    fetchAllCloudBooks(userId),
    fetchAllCloudTransactions(userId),
  ])

  const books: AccountBook[] = cloudBookRows.map(mapCloudBookToAccountBook)
  const booksToPush: AccountBook[] = []

  if (books.length === 0) {
    const createdDefault: AccountBook = {
      ...ACCOUNTS[0],
      id: generateBookUuid(),
      isDefault: true,
    }
    books.push(createdDefault)
    booksToPush.push(createdDefault)
    await upsertBooksToCloud(userId, booksToPush)
  }

  const fallbackBookId = books.find((b) => b.isDefault)?.id ?? books[0].id
  const validBookIds = new Set(books.map((b) => b.id))

  const transactions = sortTransactionsDesc(
    cloudTxRows.map((row) =>
      mapCloudTxToTiczyTransaction(row, fallbackBookId, validBookIds)
    )
  )

  return {
    books,
    transactions,
    pushedBooksCount: booksToPush.length,
    pushedTxCount: 0,
    pulledTxCount: cloudTxRows.length,
  }
}
