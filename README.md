# TICZY — Aplikasi Pencatat Keuangan Pribadi

Aplikasi manajemen keuangan pribadi berbasis **Tauri v2**, **React**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui**, dan **SQLite** (`tauri-plugin-sql`).

## Fitur Utama

- **Beranda**:
  - Kartu saldo aktif per buku (sembunyikan/tampilkan saldo, status `SURPLUS` / `DEFISIT`, ringkasan pemasukan & pengeluaran).
  - Grafik **Arus Kas Bulanan** interaktif (`BarChart` & `AreaChart`) yang otomatis menyesuaikan filter periode.
  - Filter periode (`HARI INI`, `SEP 26`, `OKT 26`, `NOV 26`, `DES 26`, `SEMUA`), filter tipe transaksi, dan **search bar sticky**.
  - **Riwayat Transaksi** dengan pagination otomatis pada mode `SEMUA` untuk ribuan data.
- **Manajemen Transaksi**:
  - Tambah & Edit transaksi melalui bottom drawer.
  - Aksi per item via klik kanan, klik-tahan (long-press), atau menu `⋮` (**Edit**, **Pilih**, **Hapus** dengan tombol *Urungkan*).
  - Mode seleksi massal (*sticky action bar*) untuk menghapus banyak transaksi sekaligus.
  - Halaman detail per nama transaksi (dikelompokkan per bulan, grafik `LineChart` frekuensi bulanan, serta ubah kategori semua transaksi sejenis sekaligus).
- **Halaman Lainnya**:
  - **Kategori**: Ringkasan persentase & daftar transaksi per kategori.
  - **Recap Keuangan**: Ringkasan pemasukan, pengeluaran, selisih bersih, rasio tabungan, dan pengeluaran terbesar.
  - **Kelola Buku**: Tambah, ubah nama, pilih buku aktif, dan hapus buku (buku `Default` tidak dapat dihapus).
  - **Import & Export JSON**: Backup dan restore data transaksi dalam format JSON.
  - **Pengaturan**: Mode Gelap/Terang/Sistem, Bahasa (`ID`/`EN`), dan 10 pilihan warna aksen dinamis.

---

## Model Data (SQLite — `sqlite:ticzy.db`)

Database lokal dikelola di [src/lib/db.ts](src/lib/db.ts) dan dirancang kompatibel dengan skema **Supabase (PostgreSQL)** serta tipe ID **UUID v4**.

### 1. Tabel `users` (Kompatibel dengan `auth.users` Supabase)

| Kolom | Tipe SQLite | Keterangan |
| --- | --- | --- |
| `id` | `TEXT PRIMARY KEY NOT NULL` | UUID v4 pengguna |
| `aud` | `TEXT NOT NULL DEFAULT 'authenticated'` | Audience Supabase Auth |
| `role` | `TEXT NOT NULL DEFAULT 'authenticated'` | Role pengguna |
| `email` | `TEXT UNIQUE` | Alamat email pengguna |
| `encrypted_password` | `TEXT` | Hash password (opsional untuk lokal) |
| `email_confirmed_at` | `TEXT` | Timestamp konfirmasi email (ISO-8601 UTC) |
| `raw_app_meta_data` | `TEXT NOT NULL` | Metadata aplikasi JSON |
| `raw_user_meta_data` | `TEXT NOT NULL` | Metadata profil JSON (mis. `full_name`) |
| `is_anonymous` | `INTEGER NOT NULL DEFAULT 0` | Status anonim (`0` / `1`) |
| `created_at` | `TEXT NOT NULL` | Waktu pembuatan (UTC ISO-8601) |
| `updated_at` | `TEXT NOT NULL` | Waktu pembaruan terakhir |
| `last_sign_in_at` | `TEXT` | Waktu login terakhir |

### 2. Tabel `books` (Kompatibel dengan `public.books` Supabase)

| Kolom | Tipe SQLite | Keterangan |
| --- | --- | --- |
| `id` | `TEXT PRIMARY KEY NOT NULL` | UUID v4 buku (Default: `00000000-0000-4000-8000-000000000001`) |
| `user_id` | `TEXT NOT NULL` | Foreign key ke `users(id)` |
| `name` | `TEXT NOT NULL` | Nama buku (mis. `PRIBADI`) |
| `description` | `TEXT` | Deskripsi buku |
| `color` | `INTEGER NOT NULL DEFAULT 21345` | Kode warna integer |
| `icon` | `TEXT NOT NULL DEFAULT 'wallet'` | Nama ikon buku |
| `is_default` | `INTEGER NOT NULL DEFAULT 0` | Penanda buku bawaan (`1` = tidak dapat dihapus) |
| `created_at` | `TEXT` | Waktu pembuatan |
| `updated_at` | `TEXT` | Waktu pembaruan terakhir |
| `is_deleted` | `INTEGER DEFAULT 0` | Soft delete (`0` = aktif, `1` = terhapus) |

### 3. Tabel `transactions` (Kompatibel dengan `public.transactions` Supabase)

| Kolom | Tipe SQLite | Keterangan |
| --- | --- | --- |
| `id` | `TEXT PRIMARY KEY NOT NULL` | UUID v4 transaksi |
| `user_id` | `TEXT NOT NULL` | Foreign key ke `users(id)` |
| `transaction_date` | `TEXT NOT NULL` | Tanggal transaksi (`YYYY-MM-DD`) |
| `description` | `TEXT` | Keterangan / nama transaksi |
| `amount` | `REAL NOT NULL DEFAULT 0` | Nominal transaksi |
| `type` | `TEXT NOT NULL` | `CHECK (type IN ('income', 'expense'))` |
| `book_id` | `TEXT` | Foreign key ke `books(id)` |
| `category` | `TEXT NOT NULL DEFAULT 'other'` | Lihat daftar kategori di bawah |
| `is_deleted` | `INTEGER DEFAULT 0` | Soft delete (`0` = aktif, `1` = terhapus) |
| `created_at` | `TEXT NOT NULL` | Waktu pembuatan |
| `updated_at` | `TEXT` | Waktu pembaruan terakhir |

**Nilai `category` yang diizinkan (`CHECK` constraint):**
`food_beverage`, `cafe_resto`, `transportation`, `laundry_cleaning`, `utilities_bills`, `subscription_entertainment`, `personal_care_beauty`, `vape_smoking`, `shopping_misc`, `educational_professional`, `loans_transfers`, `gift_social`, `electronics_technology`, `clothing_accessories`, `sports`, `movie_film`, `salary`, `other`.

**Indeks:**
- `idx_transactions_book_date` pada `(book_id, transaction_date DESC)`
- `idx_transactions_user_deleted` pada `(user_id, is_deleted)`

### 4. Format Backup JSON (`Backup_Keuangan_<timestamp>.json`)

```json
[
  {
    "id": null,
    "user_id": null,
    "transaction_date": "2026-12-14T00:00:00.000",
    "description": "Gym",
    "amount": 11000.0,
    "type": "expense",
    "category": "personal_care_beauty",
    "book_id": "00000000-0000-4000-8000-000000000001"
  }
]
```

*(Saat import, `book_id: "default"` otomatis dipetakan ke UUID buku bawaan `PRIBADI`.)*

---

## Menjalankan Proyek

```bash
# Install dependencies
npm install

# Jalankan aplikasi desktop Tauri (dengan SQLite aktif)
npm run tauri dev

# Build frontend (TypeScript + Vite)
npm run build
```

## Build Android (APK & AAB)

### Build rilis normal (PowerShell)

```powershell
# Rekomendasi: hanya target ARM (HP fisik) — hemat ~50% waktu compile & ukuran APK
npm run tauri -- android build --aab --target aarch64 armv7

# Build APK + AAB untuk semua 4 ABI (termasuk emulator x86/x86_64)
npm run tauri -- android build
```

> **Catatan:** Saat memakai `npm run`, tanda `--` setelah `tauri` wajib ada agar flag seperti `--aab` dan `--target` diteruskan ke Tauri CLI, bukan ditelan oleh `npm`.

Jika terminal lama belum membaca variabel `NDK_HOME` terbaru, jalankan dulu:
```powershell
$env:NDK_HOME = "E:\Software\Android\Sdk\ndk\28.2.13676358"
```

### Build cepat (tanpa compile ulang Rust)

Gunakan hanya jika yang berubah adalah `versionCode` atau konfigurasi Gradle/Android (kode Rust & frontend tidak berubah):

```powershell
cd src-tauri\gen\android

# Kemas ulang AAB
.\gradlew.bat bundleUniversalRelease -x rustBuildUniversalRelease -x rustBuildArm64Release -x rustBuildArmRelease -x rustBuildX86Release -x rustBuildX86_64Release

# Kemas ulang APK
.\gradlew.bat assembleUniversalRelease -x rustBuildUniversalRelease -x rustBuildArm64Release -x rustBuildArmRelease -x rustBuildX86Release -x rustBuildX86_64Release
```

### Lokasi file output

- **AAB (Play Store):** `src-tauri\gen\android\app\build\outputs\bundle\universalRelease\app-universal-release.aab`
- **APK:** `src-tauri\gen\android\app\build\outputs\apk\universal\release\app-universal-release.apk`

### Catatan konfigurasi permanen

- **Naikkan `versionCode` sebelum upload rilis baru:** `src-tauri/gen/android/app/build.gradle.kts` (`defaultConfig.versionCode`).
- **Dukungan 16 KB memory page size (`0x4000`):**
  - `src-tauri/build.rs` menyuntikkan `-Wl,-z,max-page-size=16384` dan `-Wl,-z,common-page-size=16384` langsung lewat Cargo untuk semua target Android.
  - `src-tauri/gen/android/app/build.gradle.kts` mengunci `ndkVersion = "28.2.13676358"` dan `packaging { jniLibs { useLegacyPackaging = false } }`.
  - User Environment Variable Windows `NDK_HOME` mengarah ke `E:\Software\Android\Sdk\ndk\28.2.13676358`.
- **Optimasi ukuran & waktu build (`src-tauri/Cargo.toml` `[profile.release]`):** `lto = "thin"`, `opt-level = "s"`, `panic = "abort"`, `strip = true`.
  - Peringatan *simbol debug native belum di-upload* di Google Play Console bersifat **warning** (tidak menghalangi rilis). Hindari `strip = false` + `debug = "line-tables-only"` karena membuat `.so` membengkak ~43–54 MB per ABI.

## Recommended IDE Setup

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)
