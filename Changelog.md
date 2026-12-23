# Changelog

Semua perubahan penting pada proyek **Ticzy Money Tracker** dicatat dalam file ini.

## [2.1.0] (Build 16) - 2026-12-23

### Perbaikan
- **Login Google di Android**: Memperbaiki error `Java bridge method can't be invoked on a non-injected object` pada `requestAndroidGoogleIdToken` di `src/components/ticzy/auth-view.tsx` dengan memanggil `signInWithGoogle` langsung pada objek `window.TiczyAndroid` (tanpa melepas method reference) serta menambahkan penanganan error sinkron dan pembersihan callback.

## [2.1.0] - 2026-12-18

### Fitur Baru
- **Deteksi Kategori Otomatis (AI)**: Menambahkan integrasi REST API **ModelBERTTiczy** (`POST /api/classify`) di `src/lib/category-classifier.ts` dan `AddTransactionDrawer` untuk mengisi kategori transaksi secara otomatis berdasarkan input keterangan transaksi (dengan debounce, pembatalan request otomatis, indikator loading, dan badge `Auto`).
- **Halaman Hasil Pencarian (`SearchResultsView`)**: Menambahkan halaman khusus hasil pencarian transaksi yang terbuka saat menekan **Enter** atau klik tombol search pada bilah pencarian. Dilengkapi dengan:
  - Pencarian menyeluruh di seluruh transaksi pada buku aktif.
  - Info jumlah item yang ditemukan.
  - Filter **Kategori** dinamis (hanya menampilkan kategori yang ditemukan pada hasil pencarian).
  - Filter **Sorting** berdasarkan Tanggal (Terbaru/Terlama) dan Nama (A–Z / Z–A).
  - Pagination **50 item per halaman**.
  - Ringkasan total pemasukan dan pengeluaran yang terintegrasi di bagian atas card daftar hasil.
- **Kategori Baru `Event`**: Menambahkan kategori `event` (**Event**) lengkap dengan label, warna bar, ikon `IconCalendarEvent`, dukungan SQLite `CHECK` constraint + migrasi otomatis (`src/lib/db.ts`), serta migrasi constraint `transactions_category_check` di Supabase.

### Perbaikan & Peningkatan UI/UX
- **Auto-Focus Keterangan Transaksi**: Field **Keterangan Transaksi** pada modal tambah transaksi kini otomatis aktif/fokus saat modal dibuka (`initialFocus`).
- **Navigasi Back Modal Kategori**: Menekan tombol back Android saat modal **Pilih Kategori** terbuka kini menutup modal kategori terlebih dahulu sebelum menutup modal tambah transaksi.
- **Sidebar / Drawer**: Teks nama buku aktif pada card **BUKU AKTIF** kini menggunakan overflow ellipsis (`truncate`) agar tetap satu baris.
- **Halaman Kategori**:
  - Card kategori ditampilkan **2 item per baris** (`grid-cols-2`) di semua ukuran layar.
  - Header **Ringkasan Kategori** diubah menjadi 1 baris minimalis dalam card rounded putih.
  - Card ringkasan digantikan dengan card metrik terpadu (**Pemasukan**, **Pengeluaran**, dan **Selisih Bersih** beserta persentasenya).
  - Memperbarui warna kategori **Langganan & Hiburan** menjadi kuning dan **Belanja & Lainnya** menjadi pink/merah jambu.
- **Halaman Rekap Keuangan**:
  - Header **Rekap Keuangan** dibuat 1 baris minimalis dengan background card rounded putih.
  - Menggabungkan 3 card metrik menjadi 1 card ringkasan terpadu yang lebih compact dan minimalis.
- **Halaman Profil**:
  - Menghapus section title **PROFIL PENGGUNA**.
  - Mengganti card **Transaksi** & **Total Saldo** dengan card ringkasan terpadu (**Pemasukan**, **Pengeluaran**, dan **Selisih Bersih**).
- **Halaman Beranda**: Menambah padding bawah konten utama di layar mobile (`pb-36 md:pb-6`) agar pagination tidak tertutup tombol FAB `+`.

## [2.0.0]

- Rilis awal versi 2.0.0.
