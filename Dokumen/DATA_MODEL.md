# Model Data Ticzy Keuangan (Supabase & Lokal)

Dokumen ini mencatat struktur database **Supabase** (`Ticzy-Keuangan`) beserta pemetaannya ke database **SQLite lokal** (`src/lib/db.ts`) dan model **TypeScript frontend** (`src/data/ticzy-data.ts`).

- **Supabase Project**: `Ticzy-Keuangan`
- **Project Ref / ID**: `rmtygfnjccltmvsapcwt`
- **Region**: `ap-northeast-2` (PostgreSQL 17)
- **Realtime Publication**: `supabase_realtime` aktif untuk `public.books` dan `public.transactions`
- **Generated Types**: [`src/types/supabase.ts`](../src/types/supabase.ts)

---

## Diagram Relasi Entitas (ERD)

```mermaid
erDiagram
    AUTH_USERS ||--o{ BOOKS : "memiliki (user_id)"
    AUTH_USERS ||--o{ TRANSACTIONS : "memiliki (user_id)"
    BOOKS ||--o{ TRANSACTIONS : "mengelompokkan (book_id, logis)"

    AUTH_USERS {
        uuid id PK
        text email
        timestamptz created_at
    }

    BOOKS {
        uuid id PK
        uuid user_id FK
        text name
        text description
        bigint color
        text icon
        boolean is_default
        boolean is_deleted
        timestamptz created_at
        timestamptz updated_at
    }

    TRANSACTIONS {
        uuid id PK
        uuid user_id FK
        uuid book_id
        date transaction_date
        text description
        numeric amount
        text type
        text category
        boolean is_deleted
        timestamptz created_at
        timestamptz updated_at
    }
```

> [!NOTE]
> Kolom `public.transactions.book_id` sengaja **tidak** diberi constraint `FOREIGN KEY` ke `public.books(id)` di Supabase karena terdapat 4.634 baris transaksi eksisting (termasuk 73 baris dengan `book_id IS NULL` dan beberapa `book_id` historis) sementara `public.books` belum terisi. Relasi `book_id` dijaga di level aplikasi (fallback ke `DEFAULT_BOOK_ID` jika `null`).

---

## 1. Tabel `public.books`

Menyimpan daftar buku/dompet keuangan milik pengguna.

| Kolom | Tipe Postgres | Nullable | Default | Tipe SQLite (`db.ts`) | Field `AccountBook` (`ticzy-data.ts`) | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `uuid` | No | `gen_random_uuid()` | `TEXT PRIMARY KEY` | `id` | UUID buku (`DEFAULT_BOOK_ID` = `00000000-0000-4000-8000-000000000001`) |
| `user_id` | `uuid` | No | — | `TEXT NOT NULL` | — | FK ke `auth.users(id) ON DELETE CASCADE` |
| `name` | `text` | No | — | `TEXT NOT NULL` | `label` | Nama buku |
| `description` | `text` | Yes | `NULL` | `TEXT` | `description` | Deskripsi opsional |
| `color` | `bigint` | No | `21345` | `INTEGER NOT NULL DEFAULT 21345` | `color` (hex string) | Integer warna RGB; nilai `21345` / `0` dipetakan ke `#1E88E5` |
| `icon` | `text` | No | `'wallet'::text` | `TEXT NOT NULL DEFAULT 'wallet'` | `icon` (`BookIconKey`) | Kunci ikon: `wallet`, `briefcase`, `home`, `plane`, `cart`, `gift`, `heart`, `star` |
| `is_default` | `boolean` | No | `false` | `INTEGER NOT NULL DEFAULT 0` | `isDefault` | Penanda buku utama (tidak bisa dihapus) |
| `is_deleted` | `boolean` | Yes | `false` | `INTEGER DEFAULT 0` | — | Soft delete flag |
| `created_at` | `timestamptz` | Yes | `now()` | `TEXT` | — | Waktu dibuat (UTC) |
| `updated_at` | `timestamptz` | Yes | `now()` | `TEXT` | — | Waktu diperbarui (UTC) |

### Indexes & RLS `public.books`
- **Primary Key**: `books_pkey (id)`
- **Index**: `idx_books_user_id (user_id)`
- **RLS**: Aktif (`rls_enabled = true`) dengan policy `TO authenticated` untuk `SELECT`, `INSERT`, `UPDATE` (`USING` & `WITH CHECK`), dan `DELETE` menggunakan `(select auth.uid()) = user_id`.

---

## 2. Tabel `public.transactions`

Menyimpan catatan transaksi pemasukan dan pengeluaran pengguna.

| Kolom | Tipe Postgres | Nullable | Default | Tipe SQLite (`db.ts`) | Field `TiczyTransaction` (`ticzy-data.ts`) | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `id` | `uuid` | No | `gen_random_uuid()` | `TEXT PRIMARY KEY` | `id` | UUID transaksi |
| `user_id` | `uuid` | No | — | `TEXT NOT NULL` | — | FK ke `auth.users(id)` |
| `book_id` | `uuid` | Yes | `NULL` | `TEXT` | `accountId` | ID buku; jika `NULL` di aplikasi dipetakan ke `DEFAULT_BOOK_ID` |
| `transaction_date` | `date` | No | — | `TEXT NOT NULL` | `dateIso` (`YYYY-MM-DD`) | Tanggal transaksi |
| `description` | `text` | Yes | `NULL` | `TEXT` | `title` | Judul/catatan transaksi (fallback `"Transaksi"`) |
| `amount` | `numeric` | No | `0` | `REAL NOT NULL DEFAULT 0` | `amount` | Nominal transaksi (Rupiah) |
| `type` | `text` | No | — | `TEXT NOT NULL` | `type` | CHECK: `'income'` atau `'expense'` |
| `category` | `text` | No | `'other'::text` | `TEXT NOT NULL DEFAULT 'other'` | `category` (`CategoryKey`) | CHECK 18 kategori (lihat daftar di bawah) |
| `is_deleted` | `boolean` | Yes | `false` | `INTEGER DEFAULT 0` | — | Soft delete flag |
| `created_at` | `timestamptz` | No | `timezone('utc'::text, now())` | `TEXT NOT NULL` | — | Waktu dibuat (UTC) |
| `updated_at` | `timestamptz` | Yes | `timezone('utc'::text, now())` | `TEXT` | — | Waktu diperbarui (UTC) |

### Indexes & RLS `public.transactions`
- **Primary Key**: `transactions_pkey (id)`
- **Indexes**:
  - `idx_transactions_user_id (user_id)`
  - `idx_transactions_book_date (book_id, transaction_date DESC)`
  - `idx_transactions_user_deleted (user_id, is_deleted)`
- **RLS**: Aktif (`rls_enabled = true`) dengan policy `TO authenticated` untuk `SELECT`, `INSERT`, `UPDATE` (`USING` & `WITH CHECK`), dan `DELETE` menggunakan `(select auth.uid()) = user_id`.

---

## 3. Daftar Nilai `category` (18 Kategori)

Selaras antara `transactions_category_check` (Supabase), `db.ts` (SQLite), dan `CategoryKey` (`ticzy-data.ts`):

1. `food_beverage` — Makanan & Minuman
2. `cafe_resto` — Cafe/Resto
3. `transportation` — Transportasi
4. `laundry_cleaning` — Laundry & Kebersihan
5. `utilities_bills` — Tagihan & Utilitas
6. `subscription_entertainment` — Langganan & Hiburan
7. `personal_care_beauty` — Perawatan Diri & Kecantikan
8. `vape_smoking` — Vape & Rokok
9. `shopping_misc` — Belanja & Lainnya
10. `educational_professional` — Pendidikan & Profesional
11. `loans_transfers` — Pinjaman & Transfer
12. `gift_social` — Hadiah & Sosial
13. `electronics_technology` — Elektronik & Teknologi
14. `clothing_accessories` — Pakaian & Aksesori
15. `sports` — Olahraga
16. `movie_film` — Movie/Film
17. `salary` — Gaji
18. `other` — Lainnya

---

## 4. Field Turunan di Frontend (`TiczyTransaction`)

Field berikut hanya ada di memori/UI (`src/data/ticzy-data.ts`) dan **tidak** disimpan sebagai kolom di Supabase maupun SQLite:
- `dateLabel`: format tampilan tanggal (mis. `"14 Des 2026"`)
- `groupLabel`: label grup daftar transaksi (mis. `"HARI INI"`, `"KEMARIN"`, `"MIN, 13 DES"`)
- `periodId`: `YYYY-MM` dari `dateIso`
- `synced`: status sinkronisasi lokal terhadap cloud (`boolean`)
