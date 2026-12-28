# Gatherly Frontend

Frontend **Gatherly** adalah antarmuka web untuk aplikasi manajemen kegiatan internal Divisi IT, PT Kurasi Media Nusantara. Semua teks memakai Bahasa Indonesia, dengan sapaan formal "Anda". Frontend berbicara dengan backend FastAPI di `../backend` lewat REST API `/api/v1`.

- Framework: **Vue 3** (`<script setup>`), **Vite 7**, **Vue Router 4**
- State: objek `reactive` sederhana (tanpa Pinia)
- Gaya: CSS murni dengan token di `src/styles.css` (tanpa framework CSS)
- Font: **Lato** self-hosted (`src/assets/fonts/lato-*.woff2`)
- Ikon: komponen `GIcon` berbasis SVG inline

## Cara menjalankan

Prasyarat: Node.js 20.19+ atau 22.12+ (disarankan versi terbaru) dan backend berjalan di `http://127.0.0.1:8000`.

```bash
cd frontend
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # hasil produksi di dist/
npm run preview  # mencoba hasil build secara lokal
```

- Selama pengembangan, Vite mem-proxy request `/api` ke `http://127.0.0.1:8000` (lihat `vite.config.js`), jadi frontend memanggil `/api/v1/...` tanpa konfigurasi alamat backend.
- Untuk produksi, arahkan path `/api` di web server/reverse proxy (misal Nginx) ke backend FastAPI, karena proxy Vite hanya berlaku di mode dev.
- Tidak ada file `.env` yang wajib diisi untuk frontend.

## Struktur folder

```
frontend/
  index.html                 # Judul, lang="id", meta viewport dan deskripsi
  vite.config.js             # Plugin Vue, alias @ dan vue esm-bundler, proxy /api
  DESIGN.md                  # Arah desain, token, katalog layar, alasan visual
  docs/
    rencana-frontend.md      # Rencana implementasi Tahap 2
    design/                  # Mockup FigCraft dan ekspor PNG (wireframe, high-fi, tablet)
  src/
    main.js                  # Membuat app, memasang router, registrasi komponen global
    App.vue                  # <router-view> dan host toast
    router.js                # Daftar rute + guard login dan peran
    store.js                 # State auth (reactive), sesi localStorage, toast
    api.js                   # Wrapper fetch ke /api/v1, penanganan 401, unduh file
    format.js                # Format tanggal, jam, rupiah, label status dan alasan
    ui.js                    # Komponen global: GIcon, GBadge, GDateTile, GAvatar, GModal, GEmpty
    styles.css               # Token desain, komponen, layout shell, responsif
    components/
      AppShell.vue           # Sidebar, topbar, menu per peran, lencana jumlah, navigasi tablet
      ProposalFormModal.vue  # Modal buat/ubah proposal
    views/
      LoginView.vue          # Halaman masuk
      DashboardView.vue      # Beranda: fokus, statistik, agenda, antrean, aktivitas
      ProposalView.vue       # Proposal saya dan form pengajuan
      ApprovalView.vue       # Antrean tinjauan Product Manager dan riwayat
      PicSelectionView.vue   # Pemilihan PIC: voting, sukarela, penunjukan langsung
      EventView.vue          # Daftar kegiatan dan detail (rencana, panitia, pengumuman)
      AttendanceView.vue     # Kehadiran: mode Employee dan mode PIC/PM
      ReportsView.vue        # Daftar laporan dan editor laporan + evaluasi
      UsersView.vue          # Kelola pengguna dan peran (Administrator)
    assets/fonts/            # Lato 400, 500, 700, 900 (woff2)
```

## Autentikasi dan sesi

1. Pengguna mengisi email dan kata sandi di `/login` (`POST /api/v1/auth/login`).
2. Setelah berhasil, `setSession` menyimpan `token` dan profil `pengguna` ke `localStorage` dengan kunci `gatherly_token` dan `gatherly_user`.
3. Setiap request API di `src/api.js` menambahkan header `Authorization: Bearer <token>`.
4. Jika backend membalas `401` pada endpoint selain login, sesi dihapus dan pengguna diarahkan ke `/login`.
5. Router guard (`src/router.js`) memeriksa:
   - Rute `meta.publik` (hanya `/login`) boleh diakses tanpa sesi; jika sudah login diarahkan ke `/beranda`.
   - Rute lain wajib punya token dan profil; jika belum, diarahkan ke `/login` dengan query `lanjut` agar bisa kembali setelah masuk.
   - Rute dengan `meta.peran` menolak peran yang tidak sesuai dan mengalihkan ke `/beranda`.
6. Tombol "Keluar" di topbar menghapus sesi lalu kembali ke `/login`.
7. Gagal login (401 dari `/auth/login`) menampilkan pesan dari backend, misalnya "Email atau kata sandi salah.".

## Rute dan hak akses

| Rute | Layar | Peran yang diizinkan |
| --- | --- | --- |
| `/login` | Masuk | Publik (tamu) |
| `/beranda` | Dashboard | Semua peran yang login |
| `/proposal` | Proposal | Employee, PIC, Product Manager |
| `/persetujuan` | Persetujuan | Product Manager |
| `/pemilihan-pic` | Pemilihan PIC | Employee, PIC, Product Manager |
| `/kegiatan/:id?` | Daftar dan detail kegiatan | Employee, PIC, Product Manager |
| `/kehadiran/:eventId?` | Kehadiran | Employee, PIC, Product Manager |
| `/laporan/:eventId?` | Laporan & Evaluasi | PIC, Product Manager |
| `/pengguna` | Kelola Pengguna | Administrator |
| lainnya | Dialihkan ke `/beranda` | - |

Menu sidebar di `AppShell.vue` mengikuti peran yang sama:

- **Employee**: Beranda, Proposal, Pemilihan PIC, Kegiatan, Kehadiran. Lencana angka pada menu Pemilihan PIC muncul jika ada voting terbuka yang belum dipilih.
- **PIC**: menu Employee tanpa lencana voting, ditambah Laporan & Evaluasi.
- **Product Manager**: Beranda, Proposal, Persetujuan (dengan lencana jumlah antrean), Pemilihan PIC, Kegiatan, Kehadiran, Laporan & Evaluasi.
- **Administrator**: Beranda dan Kelola Pengguna.

## Isi halaman

### Login (`/login`)
Panel kiri berisi wordmark, kartu agenda contoh (Malam Apresiasi 2026), langkah proses, dan tagline. Panel kanan berisi form email + kata sandi, opsi "Ingat saya", info peran, dan tombol Masuk.

### Beranda (`/beranda`)
Mengambil `GET /api/v1/dashboard` yang bentuknya menyesuaikan peran:
- Kartu fokus gelap untuk tindakan terpenting (voting terbuka, rencana perlu revisi, antrean persetujuan, dll).
- Statistik ringkas sesuai peran.
- Agenda kegiatan mendatang, antrean persetujuan (PM), proposal saya, dan aktivitas terbaru.

### Proposal (`/proposal`)
- Tab "Proposal saya" untuk peran non-Administrator, menampilkan status (`Draft`, `Menunggu Persetujuan`, `Disetujui`, `Perlu Revisi`, `Ditolak`).
- Tombol "Ajukan Ide" membuka `ProposalFormModal` (`POST /events`), bisa juga mengubah (`PATCH /events/{id}`) dan mengajukan (`POST /events/{id}/submit`) saat `Draft` atau `Perlu Revisi`.
- Detail menampilkan riwayat peninjauan dan catatan Product Manager.

### Persetujuan (`/persetujuan`, Product Manager)
- Dua tab: "Perlu ditinjau" (`GET /approvals?status=menunggu`) dan riwayat.
- Menampilkan isi proposal atau rencana beserta catatan tinjauan.
- Tombol keputusan: Setujui, Minta Revisi, Tolak (`POST /approvals/{id}/decision`), catatan wajib untuk revisi atau tolak.

### Pemilihan PIC (`/pemilihan-pic`)
- Daftar sesi pemilihan aktif (`GET /pic-selections`).
- Employee/PIC: melihat kandidat, memilih satu kandidat pada metode Voting (`POST .../candidates/{id}/vote`), atau mendaftar sebagai kandidat Sukarela (`POST .../candidates`).
- Product Manager: membuka sesi (`POST /events/{id}/pic-selection`) dengan metode Voting, Sukarela, atau Penunjukan Langsung, mengusulkan kandidat, menutup sesi dan menetapkan hasil (`POST .../close`), atau menunjuk langsung (`POST .../appoint`).

### Kegiatan (`/kegiatan`, `/kegiatan/:id`)
- Daftar kegiatan berstatus `Disetujui` (kecuali tahap Proposal) dengan filter pencarian.
- Detail kegiatan menampilkan garis waktu tahap (`Proposal`, `Pemilihan PIC`, `Rencana`, `Diumumkan`, `Selesai`), ringkasan, rencana terbaru, riwayat versi rencana, panitia, dan riwayat persetujuan.
- PIC: menyusun rencana baru, mengubah draft, mengajukan rencana, dan menandai pengumuman manual sudah dikirim (`POST .../announcement/acknowledge`) setelah menyalin teks pengumuman Telegram.
- Product Manager dan pengaju proposal bisa melihat detail; izin tombol mengikuti field `izin` dari API.

### Kehadiran (`/kehadiran`, `/kehadiran/:eventId`)
Dua mode dalam satu layar:
- **Employee/PIC sebagai anggota**: kartu "Kehadiran Saya" berisi status hadir/tidak hadir, tombol "Sampaikan ketidakhadiran" yang membuka modal alasan (`SAKIT`, `CUTI`, `DINAS_LUAR`, `KEPERLUAN_PRIBADI`, `LAINNYA`) dan keterangan tambahan (`PUT /events/{id}/attendance/me`), serta tombol "Batalkan ketidakhadiran" (`DELETE .../attendance/me`).
- **PIC atau Product Manager**: tiga kartu statistik (total anggota, dianggap hadir, menyampaikan tidak hadir), tab filter `Semua/Hadir/Tidak hadir`, pencarian, tabel anggota dengan paginasi 7 baris, tombol "Ubah" untuk PIC (`PATCH .../attendance/{user_id}`), tombol "Ekspor rekap" (CSV), dan "Tandai rekap selesai" untuk PIC (`POST .../attendance/finalize`).
- Setelah rekap final, semua tombol perubahan dinonaktifkan.

### Laporan & Evaluasi (`/laporan`, `/laporan/:eventId`)
- Daftar kegiatan yang sudah diumumkan beserta status laporan (`Belum dibuat`, `Draft`, `Final`) dan penanda evaluasi.
- Halaman detail berisi tiga statistik (Kehadiran, Anggota terlibat, Rencana vs realisasi), form Laporan Kegiatan (ringkasan, rekap ketidakhadiran, tautan dokumentasi) dengan aksi Simpan Laporan dan Finalisasi, serta kartu Evaluasi Monthly Meeting (ringkasan diskusi, catatan perbaikan, tanggal meeting).
- PIC dapat menyunting laporan selama belum final dan selalu dapat menyunting evaluasi. Product Manager hanya melihat.
- Setelah final, laporan terkunci dan kegiatan masuk tahap `Selesai`.

### Kelola Pengguna (`/pengguna`, Administrator)
- Statistik pengguna (total, aktif, per peran), banner info bahwa PIC ditetapkan per kegiatan.
- Tab per peran, pencarian, tabel pengguna (Nama, Subteam, Peran, Status, Terakhir masuk, Aksi), paginasi.
- Modal "Tambah pengguna" (`POST /users`) dan "Ubah peran" (`PATCH /users/{id}/role`), plus aksi aktif/nonaktifkan.

## Integrasi API

Semua panggilan backend melewati `src/api.js`:

```js
import { api, download } from '@/api'

const data = await api('/events?scope=kegiatan')                  // GET
await api('/events', { method: 'POST', body: { judul, ... } })    // JSON body
await download('/events/1/attendance/export', 'rekap.csv')        // unduh CSV
```

- Base URL: `/api/v1` (relatif terhadap origin frontend, diteruskan proxy ke FastAPI).
- `api()` mengurai `detail` error dari backend dan melempar `Error` berisi pesan Bahasa Indonesia, yang ditampilkan sebagai toast atau pesan di form.
- Respons `204` dan mode `raw` ditangani; `download()` membuat blob link untuk ekspor CSV.
- `401` pada endpoint selain `/auth/login` menghapus sesi dan mengalihkan ke halaman login.
- Daftar field status dan label tampilan ada di `src/format.js` (`ALASAN`, `TAHAP`, `METODE`, `SUMBER`, `fmtTanggal`, `fmtJam`, `fmtRupiah`, dan lain-lain).

## Sistem desain

Arah visual "Agenda Planner" mengikuti `DESIGN.md`: latar kertas hangat, kartu putih bergaris tipis, judul tebal, dan blok tanggal besar. Dial yang ditetapkan: **ENERGY 1 / RHYTHM 2 / MOTION 1**.

Token utama di `src/styles.css`:

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--ink` | `#12312C` | Sidebar, judul, kartu fokus |
| `--forest` | `#0E5A4A` | Tombol utama, tab aktif, tautan |
| `--paper` | `#F6F3EC` | Latar konten |
| `--surface` | `#FFFFFF` | Kartu, modal, input |
| `--accent` | `#C24A24` | Satu aksen: langkah aktif, tombol voting |
| `--accent-bright` | `#E07A52` | Aksen di atas latar gelap |
| `--muted` | `#5A6863` | Teks sekunder (rasio 5.27:1 di atas kertas) |
| `--control` | `#867E6E` | Tepi input dan tombol sekunder |

- Radius: kartu 16px, panel 12px, kontrol 10px, dialog 18px, badge 6px.
- Bayangan hanya dipakai untuk modal (`--shadow-modal`); tidak ada gradien, glassmorphism, atau glow.
- Tipografi Lato 400/500/700/900 yang di-host sendiri.
- Status selalu memakai badge berlabel teks, bukan warna saja.

## Komponen global

Terdaftar di `src/main.js` dari `src/ui.js` dan `src/components/AppShell.vue`:

| Komponen | Fungsi |
| --- | --- |
| `GIcon` | Ikon SVG inline: check, plus, close, chevronRight, arrowLeft, search, calendar, users, copy, send, info, clock, lock, edit, file, link, alert |
| `GBadge` | Label status dengan tone (neutral, info, success, warning, danger, accent) |
| `GDateTile` | Blok tanggal besar untuk agenda |
| `GAvatar` | Avatar inisial pengguna |
| `GModal` | Dialog dengan Teleport ke body, fokus awal di modal, focus trap Tab, tutup dengan Escape atau klik latar, mengembalikan fokus |
| `GEmpty` | Tampilan kosong untuk daftar tanpa data |
| `AppShell` | Kerangka sidebar + topbar, menu sesuai peran, tombol keluar, navigasi bawah untuk tablet, toast |

## Aksesibilitas dan responsif

- Setiap input memiliki label, tombol ikon memiliki `aria-label`, dialog memakai `role="dialog"`, `aria-modal`, dan `aria-label`.
- Fokus keyboard terlihat (`:focus-visible` outline 2px) dan focus trap bekerja di dalam modal.
- Semua tombol memiliki status hover, active, dan disabled; target sentuh minimal 44px pada kontrol utama.
- Setiap daftar memiliki state kosong (`GEmpty`), state memuat, dan pesan galat.
- Titik henti CSS: `1100px` (tablet, sidebar menyempit/menjadi navigasi bawah), `860px`, `680px`. Diverifikasi tidak ada overflow horizontal pada lebar 390px, 1024px, dan 1440px.
- `prefers-reduced-motion` menonaktifkan transisi modal dan dropdown.
- Skrip pengujian browser (di luar repo) melakukan pemeriksaan otomatis pada 38 skenario dengan 0 error konsol.

## Catatan dan simplifikasi

- `ponytail:` perbandingan "Rencana vs realisasi" di `ReportsView.vue` belum melacak angka realisasi terpisah; nilai "Sesuai" baru muncul setelah laporan difinalkan. Tambahkan field realisasi di backend dan form bila angka aktual dibutuhkan.
- Akun demo di halaman login sudah dihapus karena database produksi tidak lagi memakai data contoh. Akun dibuat Administrator lewat menu Kelola Pengguna.
- Tidak ada integrasi Telegram otomatis; PIC menyalin teks pengumuman dari halaman kegiatan lalu mengirimnya manual.
- Tidak ada payment gateway, ticketing publik, booking ruangan otomatis, chatbot AI, atau fitur sosial umum.
- Dokumentasi backend (alur bisnis, endpoint, database) ada di `../backend/README.md`.
