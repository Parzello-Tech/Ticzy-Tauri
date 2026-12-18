import Database from "@tauri-apps/plugin-sql"

import {
  ACCOUNTS,
  BOOK_COLORS,
  DEFAULT_BOOK_ID,
  formatTransactionDateMeta,
  generateBookUuid,
  INITIAL_TRANSACTIONS,
  mapBackupCategory,
  toBackupCategory,
  type AccountBook,
  type AccountId,
  type BookIconKey,
  type CategoryKey,
  type TiczyTransaction,
  type TransactionType,
} from "@/data/ticzy-data"

function colorHexToInt(hex: string | undefined): number {
  const clean = (hex ?? "#1E88E5").replace("#", "")
  const parsed = parseInt(clean, 16)
  return Number.isNaN(parsed) ? 0x1e88e5 : parsed
}

function intToColorHex(val: number | null | undefined): string {
  if (!val || val === 21345) return BOOK_COLORS[0].hex
  return `#${val.toString(16).padStart(6, "0").toUpperCase()}`
}

export const DEFAULT_USER_ID = "00000000-0000-4000-8000-000000000010"

const DB_URL = "sqlite:ticzy.db"
const FALLBACK_STORAGE_KEY = "ticzy_sqlite_fallback_v1"
const DELETED_FALLBACK_STORAGE_KEY = "ticzy_deleted_fallback_v1"
const DELETED_BOOKS_FALLBACK_STORAGE_KEY = "ticzy_deleted_books_fallback_v1"

function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    ("__TAURI_INTERNALS__" in window || "__TAURI__" in window)
  )
}

let dbPromise: Promise<Database> | null = null

async function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await Database.load(DB_URL)
      await initSchemaAndSeed(db)
      return db
    })()
  }
  return dbPromise
}

async function initSchemaAndSeed(db: Database): Promise<void> {
  await db.execute("PRAGMA foreign_keys = ON;")

  // Supabase auth.users-compatible local table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      aud TEXT NOT NULL DEFAULT 'authenticated',
      role TEXT NOT NULL DEFAULT 'authenticated',
      email TEXT UNIQUE,
      encrypted_password TEXT,
      email_confirmed_at TEXT,
      raw_app_meta_data TEXT NOT NULL DEFAULT '{"provider":"email","providers":["email"]}',
      raw_user_meta_data TEXT NOT NULL DEFAULT '{}',
      is_anonymous INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      last_sign_in_at TEXT
    );
  `)

  // Supabase public.books-compatible table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS books (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      color INTEGER NOT NULL DEFAULT 21345,
      icon TEXT NOT NULL DEFAULT 'wallet',
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      is_deleted INTEGER DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `)

  // Supabase public.transactions-compatible table
  await db.execute(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      transaction_date TEXT NOT NULL,
      description TEXT,
      amount REAL NOT NULL DEFAULT 0,
      type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      is_deleted INTEGER DEFAULT 0,
      book_id TEXT,
      updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      category TEXT NOT NULL DEFAULT 'other' CHECK (category IN (
        'food_beverage',
        'cafe_resto',
        'transportation',
        'laundry_cleaning',
        'utilities_bills',
        'subscription_entertainment',
        'personal_care_beauty',
        'vape_smoking',
        'shopping_misc',
        'educational_professional',
        'loans_transfers',
        'gift_social',
        'electronics_technology',
        'clothing_accessories',
        'sports',
        'movie_film',
        'event',
        'salary',
        'other'
      )),
      synced INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (book_id) REFERENCES books(id)
    );
  `)

  await db.execute(
    "CREATE INDEX IF NOT EXISTS idx_transactions_book_date ON transactions(book_id, transaction_date DESC);"
  )
  await db.execute(
    "CREATE INDEX IF NOT EXISTS idx_transactions_user_deleted ON transactions(user_id, is_deleted);"
  )

  // Ensure existing transactions table includes 'sports', 'movie_film', and 'event' in CHECK constraint
  const tableDef = await db.select<{ sql: string }[]>(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'transactions';"
  )
  if (
    tableDef[0]?.sql &&
    (!tableDef[0].sql.includes("'sports'") ||
      !tableDef[0].sql.includes("'movie_film'") ||
      !tableDef[0].sql.includes("'event'"))
  ) {
    const existingCols = await db.select<{ name: string }[]>(
      "PRAGMA table_info(transactions);"
    )
    const hasSyncedCol = existingCols.some((c) => c.name === "synced")
    await db.execute("PRAGMA foreign_keys = OFF;")
    await db.execute(`
      CREATE TABLE transactions_migrated (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        transaction_date TEXT NOT NULL,
        description TEXT,
        amount REAL NOT NULL DEFAULT 0,
        type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        is_deleted INTEGER DEFAULT 0,
        book_id TEXT,
        updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
        category TEXT NOT NULL DEFAULT 'other' CHECK (category IN (
          'food_beverage', 'cafe_resto', 'transportation', 'laundry_cleaning',
          'utilities_bills', 'subscription_entertainment', 'personal_care_beauty',
          'vape_smoking', 'shopping_misc', 'educational_professional',
          'loans_transfers', 'gift_social', 'electronics_technology',
          'clothing_accessories', 'sports', 'movie_film', 'event', 'salary', 'other'
        )),
        synced INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (book_id) REFERENCES books(id)
      );
    `)
    await db.execute(
      hasSyncedCol
        ? `INSERT INTO transactions_migrated (id, user_id, transaction_date, description, amount, type, created_at, is_deleted, book_id, updated_at, category, synced) SELECT id, user_id, transaction_date, description, amount, type, created_at, is_deleted, book_id, updated_at, category, synced FROM transactions;`
        : `INSERT INTO transactions_migrated (id, user_id, transaction_date, description, amount, type, created_at, is_deleted, book_id, updated_at, category) SELECT id, user_id, transaction_date, description, amount, type, created_at, is_deleted, book_id, updated_at, category FROM transactions;`
    )
    await db.execute("DROP TABLE transactions;")
    await db.execute("ALTER TABLE transactions_migrated RENAME TO transactions;")
    await db.execute(
      "CREATE INDEX IF NOT EXISTS idx_transactions_book_date ON transactions(book_id, transaction_date DESC);"
    )
    await db.execute(
      "CREATE INDEX IF NOT EXISTS idx_transactions_user_deleted ON transactions(user_id, is_deleted);"
    )
    await db.execute("PRAGMA foreign_keys = ON;")
  }

  // Seed default user if empty
  const userRows = await db.select<{ cnt: number }[]>(
    "SELECT COUNT(*) as cnt FROM users;"
  )
  if ((userRows[0]?.cnt ?? 0) === 0) {
    await db.execute(
      `INSERT INTO users (id, email, raw_user_meta_data, email_confirmed_at, last_sign_in_at)
       VALUES ($1, $2, $3, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));`,
      [
        DEFAULT_USER_ID,
        "parzivalxdd@gmail.com",
        JSON.stringify({ full_name: "MUHAMMAD KHOLIS" }),
      ]
    )
  }

  // Seed default books if empty
  const bookRows = await db.select<{ cnt: number }[]>(
    "SELECT COUNT(*) as cnt FROM books;"
  )
  if ((bookRows[0]?.cnt ?? 0) === 0) {
    for (const book of ACCOUNTS) {
      await db.execute(
        `INSERT INTO books (id, user_id, name, description, color, icon, is_default, is_deleted)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 0);`,
        [
          book.id,
          DEFAULT_USER_ID,
          book.label,
          book.description ?? null,
          colorHexToInt(book.color),
          book.icon ?? "wallet",
          book.isDefault ? 1 : 0,
        ]
      )
    }

    // Seed initial transactions only if provided
    if (INITIAL_TRANSACTIONS.length > 0) {
      await batchInsertTransactions(db, INITIAL_TRANSACTIONS)
    }
  }
}

async function batchInsertTransactions(
  db: Database,
  items: TiczyTransaction[]
): Promise<void> {
  const CHUNK_SIZE = 100
  for (let i = 0; i < items.length; i += CHUNK_SIZE) {
    const chunk = items.slice(i, i + CHUNK_SIZE)
    const placeholders: string[] = []
    const params: unknown[] = []

    chunk.forEach((tx, idx) => {
      const base = idx * 9
      placeholders.push(
        `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, 0)`
      )
      params.push(
        tx.id,
        DEFAULT_USER_ID,
        tx.dateIso,
        tx.title,
        tx.amount,
        tx.type,
        tx.accountId,
        toBackupCategory(tx.category),
        tx.synced ? 1 : 0
      )
    })

    await db.execute(
      `INSERT OR REPLACE INTO transactions (
        id, user_id, transaction_date, description, amount, type, book_id, category, synced, is_deleted
      ) VALUES ${placeholders.join(", ")};`,
      params
    )
  }
}

interface DbBookRow {
  id: string
  name: string
  description: string | null
  color: number
  icon: string
  is_default: number
}

interface DbTransactionRow {
  id: string
  transaction_date: string
  description: string | null
  amount: number
  type: string
  book_id: string | null
  category: string
  synced?: number | null
}

function mapDbRowToTransaction(row: DbTransactionRow): TiczyTransaction {
  const dateIso = row.transaction_date.slice(0, 10)
  const { dateLabel, groupLabel, periodId } =
    formatTransactionDateMeta(dateIso)
  const type: TransactionType = row.type === "income" ? "income" : "expense"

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
    accountId: row.book_id ?? DEFAULT_BOOK_ID,
    synced: row.synced === 1,
  }
}

function loadFallback(): {
  books: AccountBook[]
  transactions: TiczyTransaction[]
} {
  try {
    const raw = localStorage.getItem(FALLBACK_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed.books) && Array.isArray(parsed.transactions)) {
        return parsed
      }
    }
  } catch {
    // ignore storage errors
  }
  return { books: ACCOUNTS, transactions: INITIAL_TRANSACTIONS }
}

function saveFallback(
  books: AccountBook[],
  transactions: TiczyTransaction[]
): void {
  try {
    localStorage.setItem(
      FALLBACK_STORAGE_KEY,
      JSON.stringify({ books, transactions })
    )
  } catch {
    // ignore storage errors
  }
}

export async function loadAppData(): Promise<{
  books: AccountBook[]
  transactions: TiczyTransaction[]
}> {
  if (!isTauriRuntime()) {
    return loadFallback()
  }

  try {
    const db = await getDb()
    const bookRows = await db.select<DbBookRow[]>(
      `SELECT id, name, description, color, icon, is_default FROM books WHERE is_deleted = 0 ORDER BY is_default DESC, created_at ASC;`
    )
    const cols = await db.select<{ name: string }[]>(
      "PRAGMA table_info(transactions);"
    )
    if (!cols.some((c) => c.name === "synced")) {
      await db.execute(
        "ALTER TABLE transactions ADD COLUMN synced INTEGER NOT NULL DEFAULT 0;"
      )
    }

    const txRows = await db.select<DbTransactionRow[]>(
      `SELECT id, transaction_date, description, amount, type, book_id, category, synced
       FROM transactions
       WHERE COALESCE(is_deleted, 0) = 0
       ORDER BY transaction_date DESC, created_at DESC;`
    )

    const books: AccountBook[] =
      bookRows.length > 0
        ? bookRows.map((b) => ({
            id: b.id,
            label: b.name,
            description: b.description ?? undefined,
            color: intToColorHex(b.color),
            icon: (b.icon as BookIconKey) || "wallet",
            isDefault: b.is_default === 1 || b.id === DEFAULT_BOOK_ID,
          }))
        : ACCOUNTS

    return {
      books,
      transactions: txRows.map(mapDbRowToTransaction),
    }
  } catch (err) {
    console.warn("SQLite tidak aktif / belum di-restart, memakai localStorage:", err)
    return loadFallback()
  }
}

export async function dbAddBook(book: AccountBook): Promise<void> {
  if (!isTauriRuntime()) return
  const db = await getDb()
  await db.execute(
    `INSERT INTO books (id, user_id, name, description, color, icon, is_default, is_deleted)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 0);`,
    [
      book.id,
      DEFAULT_USER_ID,
      book.label,
      book.description ?? null,
      colorHexToInt(book.color),
      book.icon ?? "wallet",
      book.isDefault ? 1 : 0,
    ]
  )
}

export async function dbUpdateBook(book: AccountBook): Promise<void> {
  if (!isTauriRuntime()) return
  const db = await getDb()
  await db.execute(
    `UPDATE books
     SET name = $1,
         description = $2,
         color = $3,
         icon = $4,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = $5;`,
    [
      book.label,
      book.description ?? null,
      colorHexToInt(book.color),
      book.icon ?? "wallet",
      book.id,
    ]
  )
}

export async function dbDeleteBook(id: AccountId): Promise<void> {
  if (!isTauriRuntime()) return
  const db = await getDb()
  await db.execute(
    `UPDATE books SET is_deleted = 1, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = $1 AND is_default = 0;`,
    [id]
  )
}

export async function dbLoadDeletedBooks(): Promise<AccountBook[]> {
  if (!isTauriRuntime()) {
    try {
      const raw = localStorage.getItem(DELETED_BOOKS_FALLBACK_STORAGE_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as AccountBook[]) : []
    } catch {
      return []
    }
  }
  const db = await getDb()
  const rows = await db.select<DbBookRow[]>(
    `SELECT id, name, description, color, icon, is_default
     FROM books
     WHERE is_deleted = 1
     ORDER BY updated_at DESC, created_at DESC;`
  )
  return rows.map((b) => ({
    id: b.id,
    label: b.name,
    description: b.description ?? undefined,
    color: intToColorHex(b.color),
    icon: (b.icon as BookIconKey) || "wallet",
    isDefault: b.is_default === 1 || b.id === DEFAULT_BOOK_ID,
  }))
}

export function saveDeletedBooksFallback(books: AccountBook[]): void {
  try {
    localStorage.setItem(
      DELETED_BOOKS_FALLBACK_STORAGE_KEY,
      JSON.stringify(books)
    )
  } catch {
    // ignore storage errors
  }
}

export async function dbRestoreBooks(ids: string[]): Promise<void> {
  if (!isTauriRuntime() || ids.length === 0) return
  const db = await getDb()
  const placeholders = ids.map((_, idx) => `$${idx + 1}`).join(", ")
  await db.execute(
    `UPDATE books SET is_deleted = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id IN (${placeholders});`,
    ids
  )
}

export async function dbPermanentDeleteBooks(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  if (!isTauriRuntime()) {
    try {
      const raw = localStorage.getItem(DELETED_BOOKS_FALLBACK_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as AccountBook[]
        const idSet = new Set(ids)
        saveDeletedBooksFallback(parsed.filter((b) => !idSet.has(b.id)))
      }
    } catch {
      // ignore storage errors
    }
    return
  }
  const db = await getDb()
  const placeholders = ids.map((_, idx) => `$${idx + 1}`).join(", ")
  await db.execute(
    `DELETE FROM transactions WHERE book_id IN (${placeholders});`,
    ids
  )
  await db.execute(
    `DELETE FROM books WHERE id IN (${placeholders});`,
    ids
  )
}

export async function dbClearBookTransactions(
  bookId: AccountId
): Promise<void> {
  if (!isTauriRuntime()) return
  const db = await getDb()
  await db.execute(`DELETE FROM transactions WHERE book_id = $1;`, [bookId])
}

export async function dbInsertTransaction(
  tx: TiczyTransaction
): Promise<void> {
  if (!isTauriRuntime()) return
  const db = await getDb()
  const id = tx.id.length === 36 ? tx.id : generateBookUuid()
  await db.execute(
    `INSERT INTO transactions (id, user_id, transaction_date, description, amount, type, book_id, category, synced, is_deleted)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 0);`,
    [
      id,
      DEFAULT_USER_ID,
      tx.dateIso,
      tx.title,
      tx.amount,
      tx.type,
      tx.accountId,
      toBackupCategory(tx.category),
      tx.synced ? 1 : 0,
    ]
  )
}

export async function dbUpdateTransaction(
  tx: TiczyTransaction
): Promise<void> {
  if (!isTauriRuntime()) return
  const db = await getDb()
  await db.execute(
    `UPDATE transactions
     SET transaction_date = $1,
         description = $2,
         amount = $3,
         type = $4,
         book_id = $5,
         category = $6,
         synced = $7,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = $8;`,
    [
      tx.dateIso,
      tx.title,
      tx.amount,
      tx.type,
      tx.accountId,
      toBackupCategory(tx.category),
      tx.synced ? 1 : 0,
      tx.id,
    ]
  )
}

export async function dbSoftDeleteTransactions(ids: string[]): Promise<void> {
  if (!isTauriRuntime() || ids.length === 0) return
  const db = await getDb()
  const placeholders = ids.map((_, idx) => `$${idx + 1}`).join(", ")
  await db.execute(
    `UPDATE transactions SET is_deleted = 1, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id IN (${placeholders});`,
    ids
  )
}

export async function dbRestoreTransactions(ids: string[]): Promise<void> {
  if (!isTauriRuntime() || ids.length === 0) return
  const db = await getDb()
  const placeholders = ids.map((_, idx) => `$${idx + 1}`).join(", ")
  await db.execute(
    `UPDATE transactions SET is_deleted = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id IN (${placeholders});`,
    ids
  )
}

export async function dbLoadDeletedTransactions(): Promise<TiczyTransaction[]> {
  if (!isTauriRuntime()) {
    try {
      const raw = localStorage.getItem(DELETED_FALLBACK_STORAGE_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as TiczyTransaction[]) : []
    } catch {
      return []
    }
  }
  const db = await getDb()
  const rows = await db.select<DbTransactionRow[]>(
    `SELECT id, transaction_date, description, amount, type, book_id, category, synced
     FROM transactions
     WHERE is_deleted = 1
     ORDER BY updated_at DESC, transaction_date DESC;`
  )
  return rows.map(mapDbRowToTransaction)
}

export function saveDeletedFallback(items: TiczyTransaction[]): void {
  try {
    localStorage.setItem(DELETED_FALLBACK_STORAGE_KEY, JSON.stringify(items))
  } catch {
    // ignore storage errors
  }
}

export async function dbPermanentDeleteTransactions(
  ids: string[]
): Promise<void> {
  if (ids.length === 0) return
  if (!isTauriRuntime()) {
    try {
      const raw = localStorage.getItem(DELETED_FALLBACK_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as TiczyTransaction[]
        const idSet = new Set(ids)
        saveDeletedFallback(parsed.filter((t) => !idSet.has(t.id)))
      }
    } catch {
      // ignore storage errors
    }
    return
  }
  const db = await getDb()
  const placeholders = ids.map((_, idx) => `$${idx + 1}`).join(", ")
  await db.execute(
    `DELETE FROM transactions WHERE id IN (${placeholders});`,
    ids
  )
}

export async function dbUpdateCategoryForTitle(
  accountId: AccountId,
  title: string,
  category: CategoryKey
): Promise<void> {
  if (!isTauriRuntime()) return
  const db = await getDb()
  await db.execute(
    `UPDATE transactions
     SET category = $1, synced = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE book_id = $2 AND LOWER(TRIM(description)) = LOWER(TRIM($3)) AND COALESCE(is_deleted, 0) = 0;`,
    [toBackupCategory(category), accountId, title]
  )
}

export async function dbUpsertTransactions(
  items: TiczyTransaction[]
): Promise<void> {
  if (!isTauriRuntime() || items.length === 0) return
  const db = await getDb()
  await batchInsertTransactions(db, items)
}

export async function dbMarkTransactionsSynced(ids: string[]): Promise<void> {
  if (!isTauriRuntime() || ids.length === 0) return
  const db = await getDb()
  const placeholders = ids.map((_, idx) => `$${idx + 1}`).join(", ")
  await db.execute(
    `UPDATE transactions SET synced = 1 WHERE id IN (${placeholders});`,
    ids
  )
}

export async function dbResetToGuestFresh(): Promise<void> {
  try {
    localStorage.removeItem(FALLBACK_STORAGE_KEY)
    localStorage.removeItem(DELETED_FALLBACK_STORAGE_KEY)
    localStorage.removeItem(DELETED_BOOKS_FALLBACK_STORAGE_KEY)
  } catch {
    // ignore storage errors
  }
  if (!isTauriRuntime()) return
  const db = await getDb()
  await db.execute("DELETE FROM transactions;")
  await db.execute("DELETE FROM books;")
  const defaultBook = ACCOUNTS[0]
  if (defaultBook) {
    await db.execute(
      `INSERT INTO books (id, user_id, name, description, color, icon, is_default, is_deleted)
       VALUES ($1, $2, $3, $4, $5, $6, 1, 0);`,
      [
        defaultBook.id,
        DEFAULT_USER_ID,
        defaultBook.label,
        defaultBook.description ?? null,
        colorHexToInt(defaultBook.color),
        defaultBook.icon ?? "wallet",
      ]
    )
  }
}

export async function dbReplaceAllSyncedData(
  books: AccountBook[],
  transactions: TiczyTransaction[],
  userId: string = DEFAULT_USER_ID
): Promise<void> {
  if (!isTauriRuntime()) return
  const db = await getDb()
  await db.execute("INSERT OR IGNORE INTO users (id) VALUES ($1);", [userId])
  await db.execute("DELETE FROM transactions;")
  await db.execute("DELETE FROM books;")
  for (const book of books) {
    await db.execute(
      `INSERT INTO books (id, user_id, name, description, color, icon, is_default, is_deleted)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 0);`,
      [
        book.id,
        userId,
        book.label,
        book.description ?? null,
        colorHexToInt(book.color),
        book.icon ?? "wallet",
        book.isDefault ? 1 : 0,
      ]
    )
  }
  await batchInsertTransactions(db, transactions)
}

export async function dbReplaceAllTransactions(
  items: TiczyTransaction[]
): Promise<void> {
  if (!isTauriRuntime()) return
  const db = await getDb()
  await db.execute("DELETE FROM transactions;")
  await batchInsertTransactions(db, items)
}

export { saveFallback }
