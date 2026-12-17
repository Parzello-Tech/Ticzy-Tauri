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
import type { TablesInsert } from "@/types/supabase"

const LAST_SYNC_STORAGE_PREFIX = "ticzy_last_synced_at_"
const PENDING_DELETE_STORAGE_PREFIX = "ticzy_pending_deletes_"
const BOOKS_SELECT =
  "id, name, description, color, icon, is_default, is_deleted, updated_at"
const TX_SELECT =
  "id, book_id, transaction_date, description, amount, type, category, is_deleted, updated_at"

export interface CloudBookSlim {
  id: string
  name: string
  description: string | null
  color: number
  icon: string
  is_default: boolean
  is_deleted: boolean | null
  updated_at: string | null
}

export interface CloudTxSlim {
  id: string
  book_id: string | null
  transaction_date: string
  description: string | null
  amount: number
  type: string
  category: string
  is_deleted: boolean | null
  updated_at: string | null
}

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

export function getLastSyncedAt(userId: string): string | null {
  try {
    return localStorage.getItem(`${LAST_SYNC_STORAGE_PREFIX}${userId}`)
  } catch {
    return null
  }
}

export function setLastSyncedAt(userId: string, iso: string): void {
  try {
    localStorage.setItem(`${LAST_SYNC_STORAGE_PREFIX}${userId}`, iso)
  } catch {
    // ignore storage errors
  }
}

export function clearLastSyncedAt(userId: string): void {
  try {
    localStorage.removeItem(`${LAST_SYNC_STORAGE_PREFIX}${userId}`)
  } catch {
    // ignore storage errors
  }
}

interface PendingDeletes {
  txIds: string[]
  bookIds: string[]
  clearBookIds: string[]
}

export function getPendingDeletes(userId: string): PendingDeletes {
  try {
    const raw = localStorage.getItem(`${PENDING_DELETE_STORAGE_PREFIX}${userId}`)
    if (!raw) return { txIds: [], bookIds: [], clearBookIds: [] }
    const parsed = JSON.parse(raw) as Partial<PendingDeletes>
    return {
      txIds: Array.isArray(parsed.txIds) ? parsed.txIds : [],
      bookIds: Array.isArray(parsed.bookIds) ? parsed.bookIds : [],
      clearBookIds: Array.isArray(parsed.clearBookIds)
        ? parsed.clearBookIds
        : [],
    }
  } catch {
    return { txIds: [], bookIds: [], clearBookIds: [] }
  }
}

function savePendingDeletes(userId: string, data: PendingDeletes): void {
  try {
    localStorage.setItem(
      `${PENDING_DELETE_STORAGE_PREFIX}${userId}`,
      JSON.stringify(data)
    )
  } catch {
    // ignore storage errors
  }
}

export function addPendingTxDeletes(userId: string, ids: string[]): void {
  if (ids.length === 0) return
  const current = getPendingDeletes(userId)
  const merged = Array.from(new Set([...current.txIds, ...ids]))
  savePendingDeletes(userId, { ...current, txIds: merged })
}

export function removePendingTxDeletes(userId: string, ids: string[]): void {
  if (ids.length === 0) return
  const removeSet = new Set(ids)
  const current = getPendingDeletes(userId)
  savePendingDeletes(userId, {
    ...current,
    txIds: current.txIds.filter((id) => !removeSet.has(id)),
  })
}

export function addPendingBookDelete(userId: string, bookId: string): void {
  const current = getPendingDeletes(userId)
  const merged = Array.from(new Set([...current.bookIds, bookId]))
  savePendingDeletes(userId, { ...current, bookIds: merged })
}

export function removePendingBookDelete(userId: string, bookId: string): void {
  const current = getPendingDeletes(userId)
  savePendingDeletes(userId, {
    ...current,
    bookIds: current.bookIds.filter((id) => id !== bookId),
  })
}

export function addPendingBookClear(userId: string, bookId: string): void {
  const current = getPendingDeletes(userId)
  const merged = Array.from(new Set([...current.clearBookIds, bookId]))
  savePendingDeletes(userId, { ...current, clearBookIds: merged })
}

export function removePendingBookClear(userId: string, bookId: string): void {
  const current = getPendingDeletes(userId)
  savePendingDeletes(userId, {
    ...current,
    clearBookIds: current.clearBookIds.filter((id) => id !== bookId),
  })
}

export function clearPendingDeletes(userId: string): void {
  try {
    localStorage.removeItem(`${PENDING_DELETE_STORAGE_PREFIX}${userId}`)
  } catch {
    // ignore storage errors
  }
}

export async function flushPendingDeletes(userId: string): Promise<void> {
  if (!isSupabaseConfigured()) return
  const pending = getPendingDeletes(userId)
  if (pending.txIds.length > 0) {
    const ok = await softDeleteTransactionsInCloud(userId, pending.txIds)
    if (ok) removePendingTxDeletes(userId, pending.txIds)
  }
  for (const bookId of pending.bookIds) {
    const ok = await softDeleteBookInCloud(userId, bookId)
    if (ok) removePendingBookDelete(userId, bookId)
  }
  for (const bookId of pending.clearBookIds) {
    const ok = await clearBookTransactionsInCloud(userId, bookId)
    if (ok) removePendingBookClear(userId, bookId)
  }
}

export function mapCloudBookToAccountBook(row: CloudBookSlim): AccountBook {
  return {
    id: row.id,
    label: row.name,
    description: row.description ?? undefined,
    color: intToColorHex(row.color),
    icon: (row.icon as BookIconKey) || "wallet",
    isDefault: Boolean(row.is_default),
  }
}

export function mapCloudTxToTiczyTransaction(
  row: CloudTxSlim,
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

export function sortTransactionsDesc(
  items: TiczyTransaction[]
): TiczyTransaction[] {
  return [...items].sort((a, b) => b.dateIso.localeCompare(a.dateIso))
}

function computeNextSyncCursor(
  bookRows: CloudBookSlim[],
  txRows: CloudTxSlim[],
  fallbackCursor?: string | null
): string {
  let maxIso = ""
  for (const r of bookRows) {
    if (r.updated_at && r.updated_at > maxIso) maxIso = r.updated_at
  }
  for (const r of txRows) {
    if (r.updated_at && r.updated_at > maxIso) maxIso = r.updated_at
  }
  if (maxIso) return maxIso
  if (fallbackCursor) return fallbackCursor
  return new Date(Date.now() - 10_000).toISOString()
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

async function fetchCloudBooks(
  userId: string,
  sinceIso?: string | null
): Promise<CloudBookSlim[]> {
  let query = supabase
    .from("books")
    .select(BOOKS_SELECT)
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true })

  if (sinceIso) {
    query = query.gte("updated_at", sinceIso)
  } else {
    query = query.or("is_deleted.is.null,is_deleted.eq.false")
  }

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as CloudBookSlim[]
}

async function fetchCloudTransactions(
  userId: string,
  sinceIso?: string | null
): Promise<CloudTxSlim[]> {
  const pageSize = 1000
  let from = 0
  const allRows: CloudTxSlim[] = []

  while (true) {
    let query = supabase
      .from("transactions")
      .select(TX_SELECT)
      .eq("user_id", userId)
      .order("transaction_date", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + pageSize - 1)

    if (sinceIso) {
      query = query.gte("updated_at", sinceIso)
    } else {
      query = query.or("is_deleted.is.null,is_deleted.eq.false")
    }

    const { data, error } = await query
    if (error) throw error
    if (!data || data.length === 0) break

    allRows.push(...(data as CloudTxSlim[]))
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
  isDelta: boolean
}

/**
 * Incremental delta sync: only pulls rows updated since `last_synced_at`
 * and pushes local unsynced items. Falls back to full merge when no cursor exists.
 */
export async function syncDelta({
  userId,
  localBooks,
  localTransactions,
  skipCountCheck = false,
}: {
  userId: string
  localBooks: AccountBook[]
  localTransactions: TiczyTransaction[]
  skipCountCheck?: boolean
}): Promise<SyncResult> {
  const lastSyncedAt = getLastSyncedAt(userId)
  if (!lastSyncedAt || localBooks.length === 0) {
    return syncMergeGuestAndCloud({ userId, localBooks, localTransactions })
  }

  await flushPendingDeletes(userId)
  const remainingDeletes = getPendingDeletes(userId)
  const blockedTxIds = new Set(remainingDeletes.txIds)
  const blockedBookIds = new Set(remainingDeletes.bookIds)

  const [deltaBooks, deltaTxs, cloudStatus] = await Promise.all([
    fetchCloudBooks(userId, lastSyncedAt),
    fetchCloudTransactions(userId, lastSyncedAt),
    skipCountCheck ? Promise.resolve(null) : inspectCloudAccountStatus(userId),
  ])

  const bookMap = new Map<string, AccountBook>(
    localBooks.map((b) => [b.id, b])
  )

  for (const row of deltaBooks) {
    if (row.is_deleted || blockedBookIds.has(row.id)) {
      bookMap.delete(row.id)
    } else {
      bookMap.set(row.id, mapCloudBookToAccountBook(row))
    }
  }

  const mergedBooks = Array.from(bookMap.values())
  if (mergedBooks.length === 0) {
    mergedBooks.push({ ...ACCOUNTS[0], id: generateBookUuid(), isDefault: true })
  }

  const fallbackBookId =
    mergedBooks.find((b) => b.isDefault)?.id ?? mergedBooks[0].id
  const validBookIds = new Set(mergedBooks.map((b) => b.id))

  const txMap = new Map<string, TiczyTransaction>(
    localTransactions.map((tx) => [tx.id, tx])
  )

  for (const row of deltaTxs) {
    const existingLocal = txMap.get(row.id)
    if (row.is_deleted || blockedTxIds.has(row.id)) {
      if (!existingLocal || existingLocal.synced) {
        txMap.delete(row.id)
      }
      continue
    }
    // Keep unsynced local edits until pushed
    if (existingLocal && !existingLocal.synced) continue
    txMap.set(
      row.id,
      mapCloudTxToTiczyTransaction(row, fallbackBookId, validBookIds)
    )
  }

  const txToPush: TiczyTransaction[] = []
  for (const [id, tx] of txMap.entries()) {
    if (!tx.synced) {
      const normalized: TiczyTransaction = {
        ...tx,
        id: ensureUuid(id),
        accountId: validBookIds.has(tx.accountId)
          ? tx.accountId
          : fallbackBookId,
        synced: true,
      }
      txToPush.push(normalized)
      txMap.set(id, normalized)
    }
  }

  await upsertTransactionsToCloud(userId, txToPush)

  // If local count is still behind cloud (e.g. clock skew or missed rows), do a full pull
  if (
    cloudStatus &&
    (txMap.size < cloudStatus.cloudTransactionCount ||
      mergedBooks.length < cloudStatus.cloudBookCount)
  ) {
    return syncMergeGuestAndCloud({
      userId,
      localBooks: mergedBooks,
      localTransactions: Array.from(txMap.values()),
      forceFullPull: true,
    })
  }

  setLastSyncedAt(
    userId,
    computeNextSyncCursor(deltaBooks, deltaTxs, lastSyncedAt)
  )

  return {
    books: mergedBooks,
    transactions: sortTransactionsDesc(Array.from(txMap.values())),
    pushedBooksCount: 0,
    pushedTxCount: txToPush.length,
    pulledTxCount: deltaTxs.length,
    isDelta: true,
  }
}

export async function syncMergeGuestAndCloud({
  userId,
  localBooks,
  localTransactions,
  forceFullPull = false,
}: {
  userId: string
  localBooks: AccountBook[]
  localTransactions: TiczyTransaction[]
  forceFullPull?: boolean
}): Promise<SyncResult> {
  const existingCursor = getLastSyncedAt(userId)
  if (
    !forceFullPull &&
    existingCursor &&
    localTransactions.some((t) => t.synced)
  ) {
    return syncDelta({ userId, localBooks, localTransactions })
  }

  await flushPendingDeletes(userId)
  const remainingDeletes = getPendingDeletes(userId)
  const blockedTxIds = new Set(remainingDeletes.txIds)
  const blockedBookIds = new Set(remainingDeletes.bookIds)

  const [cloudBookRows, cloudTxRows] = await Promise.all([
    fetchCloudBooks(userId),
    fetchCloudTransactions(userId),
  ])

  const mergedBooks: AccountBook[] = cloudBookRows
    .filter((row) => !blockedBookIds.has(row.id))
    .map(mapCloudBookToAccountBook)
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
    if (blockedTxIds.has(row.id)) continue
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
  setLastSyncedAt(userId, computeNextSyncCursor(cloudBookRows, cloudTxRows))

  return {
    books: mergedBooks,
    transactions: sortTransactionsDesc(Array.from(txMap.values())),
    pushedBooksCount: booksToPush.length,
    pushedTxCount: txToPush.length,
    pulledTxCount: cloudTxRows.length,
    isDelta: false,
  }
}

export async function syncUseCloudOnly(userId: string): Promise<SyncResult> {
  const [cloudBookRows, cloudTxRows] = await Promise.all([
    fetchCloudBooks(userId),
    fetchCloudTransactions(userId),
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

  setLastSyncedAt(userId, computeNextSyncCursor(cloudBookRows, cloudTxRows))

  return {
    books,
    transactions,
    pushedBooksCount: booksToPush.length,
    pushedTxCount: 0,
    pulledTxCount: cloudTxRows.length,
    isDelta: false,
  }
}

export async function pushSingleTransactionToCloud(
  userId: string,
  tx: TiczyTransaction
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false
  const { error } = await supabase.from("transactions").upsert(
    {
      id: ensureUuid(tx.id),
      user_id: userId,
      book_id: tx.accountId,
      transaction_date: tx.dateIso,
      description: tx.title,
      amount: tx.amount,
      type: tx.type,
      category: toBackupCategory(tx.category),
      is_deleted: false,
    },
    { onConflict: "id" }
  )
  return !error
}

export async function softDeleteTransactionsInCloud(
  userId: string,
  ids: string[]
): Promise<boolean> {
  if (!isSupabaseConfigured() || ids.length === 0) return false
  const { error } = await supabase
    .from("transactions")
    .update({ is_deleted: true })
    .eq("user_id", userId)
    .in("id", ids)
  return !error
}

export async function pushSingleBookToCloud(
  userId: string,
  book: AccountBook
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false
  const { error } = await supabase.from("books").upsert(
    {
      id: ensureUuid(book.id),
      user_id: userId,
      name: book.label,
      description: book.description ?? null,
      color: colorHexToInt(book.color),
      icon: book.icon ?? "wallet",
      is_default: Boolean(book.isDefault),
      is_deleted: false,
    },
    { onConflict: "id" }
  )
  return !error
}

export async function softDeleteBookInCloud(
  userId: string,
  bookId: string
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false
  const { error } = await supabase
    .from("books")
    .update({ is_deleted: true })
    .eq("user_id", userId)
    .eq("id", bookId)
  return !error
}

export async function clearBookTransactionsInCloud(
  userId: string,
  bookId: string
): Promise<boolean> {
  if (!isSupabaseConfigured()) return false
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("user_id", userId)
    .eq("book_id", bookId)
  return !error
}

export async function fetchDeletedTransactionsFromCloud(
  userId: string,
  books: AccountBook[]
): Promise<TiczyTransaction[]> {
  if (!isSupabaseConfigured()) return []
  const { data, error } = await supabase
    .from("transactions")
    .select(TX_SELECT)
    .eq("user_id", userId)
    .eq("is_deleted", true)
    .order("updated_at", { ascending: false })
    .order("transaction_date", { ascending: false })
    .limit(500)

  if (error || !data) return []

  const fallbackBookId =
    books.find((b) => b.isDefault)?.id ?? books[0]?.id ?? DEFAULT_BOOK_ID
  const validBookIds = new Set(books.map((b) => b.id))

  return (data as CloudTxSlim[]).map((row) =>
    mapCloudTxToTiczyTransaction(row, fallbackBookId, validBookIds)
  )
}

export async function restoreDeletedTransactionsInCloud(
  userId: string,
  ids: string[]
): Promise<boolean> {
  if (!isSupabaseConfigured() || ids.length === 0) return false
  const { error } = await supabase
    .from("transactions")
    .update({ is_deleted: false })
    .eq("user_id", userId)
    .in("id", ids)
  return !error
}

export async function permanentDeleteTransactionsInCloud(
  userId: string,
  ids: string[]
): Promise<boolean> {
  if (!isSupabaseConfigured() || ids.length === 0) return false
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("user_id", userId)
    .in("id", ids)
  return !error
}

export async function fetchDeletedBooksFromCloud(
  userId: string
): Promise<AccountBook[]> {
  if (!isSupabaseConfigured()) return []
  const { data, error } = await supabase
    .from("books")
    .select(BOOKS_SELECT)
    .eq("user_id", userId)
    .eq("is_deleted", true)
    .order("updated_at", { ascending: false })

  if (error || !data) return []
  return (data as CloudBookSlim[]).map(mapCloudBookToAccountBook)
}

export async function restoreDeletedBooksInCloud(
  userId: string,
  ids: string[]
): Promise<boolean> {
  if (!isSupabaseConfigured() || ids.length === 0) return false
  const { error } = await supabase
    .from("books")
    .update({ is_deleted: false })
    .eq("user_id", userId)
    .in("id", ids)
  return !error
}

export async function permanentDeleteBooksInCloud(
  userId: string,
  ids: string[]
): Promise<boolean> {
  if (!isSupabaseConfigured() || ids.length === 0) return false
  const { error } = await supabase
    .from("books")
    .delete()
    .eq("user_id", userId)
    .in("id", ids)
  return !error
}
