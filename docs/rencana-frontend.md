# Rencana Tahap 2: Vue.js, FastAPI, MySQL

Status: **perencanaan, menunggu persetujuan desain**. Belum ada kode aplikasi yang ditulis. Isi folder saat ini hanya `opencode.json`, `DESIGN.md`, dan `docs/` (berkas desain + dokumen ini).

Acuan visual dan token: `DESIGN.md`. Acuan data: ERD dan use case tim (nama tabel dan field mengikuti ERD; dokumen ini tidak mengubah skema).

## 1. Ringkasan teknis yang diusulkan

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Frontend | Vue 3 (`<script setup>`) + Vite + Vue Router + Pinia | Stack yang ditetapkan brief; Pinia hanya untuk sesi auth dan state UI kecil |
| Gaya | CSS murni dengan variabel token dari `DESIGN.md` | Tanpa UI kit; tampilan mockup sudah spesifik dan tidak perlu komponen pihak ketiga |
| HTTP | `fetch` lewat satu modul `api/client.js` | Menghindari dependensi tambahan; cukup untuk REST JSON |
| Font | Lato woff2 di-host lokal | Kebutuhan tampilan; tanpa CDN eksternal |
| Backend | FastAPI + Uvicorn, SQLAlchemy 2 + Alembic, PyMySQL, Pydantic v2 | Stack yang ditetapkan brief; migrasi skema lewat Alembic |
| Auth | Login email + kata sandi, JWT akses (Bearer), hash kata sandi (Argon2/bcrypt) | Sesi internal; tidak ada pendaftaran publik |
| Pengujian | Pytest + HTTPX (Aturan bisnis API), Vitest untuk komponen kritis, Playwright opsional untuk smoke test | Cukup untuk memverifikasi aturan voting, persetujuan, dan kehadiran |

Semua penambahan pustaka di atas perlu dikonfirmasi sebelum instalasi karena repo belum memiliki `package.json` maupun dependensi Python.

Lokasi yang diasumsikan: aplikasi frontend di repo ini (`/home/riva/Gatherly/frontend`), backend di `/home/riva/Gatherly/backend` (saudara folder frontend). Jika backend harus berada di dalam repo frontend, struktur `backend/` menyesuaikan.

## 2. Struktur folder usulan

```
frontend/
  index.html
  package.json
  vite.config.js
  src/
    main.js
    App.vue
    router/index.js
    api/client.js
    api/auth.js, events.js, approvals.js, picSelections.js, attendance.js, reports.js, users.js, dashboard.js
    stores/auth.js, ui.js
    assets/styles/tokens.css, base.css
    assets/fonts/ (Lato woff2)
    layouts/AppShell.vue, AuthLayout.vue
    components/ui/ AppButton, AppInput, AppSelect, AppTextarea, StatusBadge, DateTile, PageHeader, TabsBar,
                    StepTimeline, DataTable, ModalDialog, ConfirmDialog, EmptyState, ErrorBanner, LoadingBlock,
                    InfoBanner, LockedBox, ToastHost, ProgressBar
    components/domain/ SidebarNav, TopbarBar, FokusCard, AgendaCard, StatCard, ProposalList, ProposalDetail,
                      ProposalFormModal, ApprovalQueue, ApprovalDetail, DecisionForm, CandidateCard, VoteStatus,
                      DirectAppointmentModal, PlanForm, PlanVersionList, CommitteeList, AnnouncementPanel,
                      AbsenceModal, AttendanceTable, ReportPanel, EvaluationPanel, UserTable, RoleChangeModal
    views/ LoginView, DashboardView, ProposalView, ApprovalView, PicSelectionView, EventView,
           AttendanceView, ReportsView, UsersView, NotFoundView
    composables/ useRole.js, useToast.js, useConfirm.js
backend/
  app/main.py, core/ (config, security), db/ (session, base), models/, schemas/, api/v1/, services/, dependencies.py
  alembic/ (migrasi), tests/
```

Tidak ada abstraksi tambahan di luar yang dipakai layar: setiap komponen `ui` muncul minimal di dua layar atau dipakai ulang oleh varian peran.

## 3. Rute, view, komponen, dan endpoint

| Layar mockup | Rute | View | Komponen kunci | Endpoint utama |
| --- | --- | --- | --- | --- |
| 01 Login | `/login` | `LoginView` | `AuthLayout`, `AppInput`, `AppButton` | `POST /api/v1/auth/login` |
| 02, 03, T-01 Dashboard | `/beranda` | `DashboardView` | `FokusCard`, `AgendaCard`, `StatCard`, tabel proposal, antrean keputusan, aktivitas | `GET /api/v1/dashboard` |
| 04 Proposal | `/proposal`, `/proposal/:id` | `ProposalView` | `ProposalList`, `ProposalDetail`, `ProposalFormModal` | `GET/POST /api/v1/events`, `PATCH /api/v1/events/:id`, `POST /api/v1/events/:id/submit` |
| 05 Persetujuan | `/persetujuan`, `/persetujuan/:kind/:id` | `ApprovalView` | `ApprovalQueue`, `ApprovalDetail`, `DecisionForm` | `GET /api/v1/approvals`, `POST /api/v1/approvals/:id/decision` |
| 06, 07 Pemilihan PIC | `/pemilihan-pic`, `/pemilihan-pic/:eventId` | `PicSelectionView` | `CandidateCard`, `VoteStatus`, `DirectAppointmentModal` | `/api/v1/events/:id/pic-selection` (lihat bagian 5) |
| 08 Kegiatan | `/kegiatan/:id` | `EventView` | `StepTimeline`, `PlanForm`, `PlanVersionList`, `AnnouncementPanel`, `CommitteeList` | `/api/v1/events/:id/plans`, `/committees`, `/announcement/acknowledge` |
| 09, 10, T-02 Kehadiran | `/kehadiran`, `/kehadiran/:eventId` | `AttendanceView` | `StatCard`, tabel kehadiran, `AbsenceModal`, `InfoBanner` | `/api/v1/events/:id/attendance`, `PUT/DELETE .../me`, `PATCH .../:userId`, `POST .../finalize`, `GET .../export` |
| 11 Laporan & Evaluasi | `/laporan`, `/laporan/:eventId` | `ReportsView` | `ReportPanel`, `EvaluationPanel` | `GET/PUT /api/v1/events/:id/report`, `/evaluation`, `POST .../report/finalize` |
| 12 Kelola Pengguna | `/pengguna` | `UsersView` | `UserTable`, `RoleChangeModal`, `TabsBar` | `GET/POST /api/v1/users`, `PATCH /api/v1/users/:id/role` |

Halaman indeks (`/proposal`, `/pemilihan-pic`, `/kehadiran`, `/laporan`, `/kegiatan`) memilih item pertama atau menampilkan state kosong bila belum ada data. Mockup menampilkan item terpilih di panel detail, jadi pola daftar + detail yang sama dipakai.

## 4. Matriks navigasi dan akses per peran

| Halaman | Employee | PIC | Product Manager | Administrator |
| --- | --- | --- | --- | --- |
| Login | ya | ya | ya | ya |
| Beranda | ya | ya | ya | ya |
| Proposal | proposal sendiri (buat/ubah saat Draft atau Perlu Revisi) | sama seperti Employee | lihat semua | tidak |
| Persetujuan | tidak | tidak | ya (putuskan) | tidak |
| Pemilihan PIC | lihat, menjadi kandidat, memberi suara | sama seperti Employee | buka/tutup, tetapkan metode, tetapkan hasil | tidak |
| Kegiatan | lihat kegiatan yang diumumkan, rencana disetujui | kelola kegiatan yang ia pimpin | lihat semua | tidak |
| Kehadiran | lihat milik sendiri, sampaikan atau batalkan ketidakhadiran | rekap untuk kegiatan yang ia pimpin | lihat semua | tidak |
| Laporan & Evaluasi | tidak | isi laporan dan catatan evaluasi untuk kegiatan yang ia pimpin | lihat semua | tidak |
| Kelola Pengguna | tidak | tidak | tidak | ya |

Catatan peran:

- Label peran di topbar mengikuti ERD: Employee, PIC, Product Manager, Administrator. Pengguna dengan peran dasar Employee yang ditetapkan sebagai PIC mendapat akses kelola hanya untuk kegiatan tersebut (object-level), tanpa mengubah peran dasarnya. Karena itu Bima Santoso tampil sebagai "PIC · Backend" saat membuka kegiatannya.
- Pembatasan dilakukan di router guard (menu dan rute) dan di backend (dependency peran + pemeriksaan kepemilikan objek). Menu tidak pernah mengarah ke halaman yang tidak ada.

## 5. Rencana API FastAPI dan pemetaan ERD

Semua endpoint memakai awalan `/api/v1`, mengembalikan JSON, dan memerlukan token kecuali login. Kolom tabel mengikuti ERD tim; daftar field di bawah hanya yang dipakai alur layar.

### 5.1 Entitas ERD dan pemakaiannya

| Entitas | Dipakai untuk | Layar terkait |
| --- | --- | --- |
| `ROLE` | Definisi peran dan batas akses | 01, 12 |
| `USER` | Akun, nama, email, subteam, status aktif | 01, 06, 07, 09, 12 |
| `EVENT` | Ide/proposal kegiatan, status, pengaju, PIC yang ditetapkan, jadwal | 02-11 |
| `EVENT_PLAN` | Versi rencana (tanggal, waktu, lokasi, anggaran, agenda, status) | 05, 08 |
| `APPROVAL` | Keputusan PM untuk tahap Proposal dan Rencana akhir (catatan, waktu, keputusan) | 03, 04, 05, 08 |
| `PIC_SELECTION` | Sesi pemilihan PIC per kegiatan (metode, status, batas waktu) | 06, 07 |
| `PIC_CANDIDATE` | Calon PIC dalam satu sesi (sumber Sukarela, Diusulkan, atau Penunjukan Langsung) | 06, 07 |
| `PIC_VOTE` | Satu suara per anggota untuk satu kandidat (dapat diubah sebelum ditutup) | 06 |
| `EVENT_COMMITTEE` | Daftar panitia; diisi otomatis dengan seluruh anggota Divisi IT aktif saat proposal disetujui | 08, 09, 10 |
| `ATTENDANCE` | Hanya mencatat penyimpangan dari default hadir (status tidak hadir, alasan, catatan, waktu) | 09, 10, 11 |
| `EVENT_REPORT` | Laporan kegiatan (ringkasan, rekap ketidakhadiran, tautan dokumentasi, status Draft/Final) | 11 |
| `EVENT_EVALUATION` | Catatan evaluasi Monthly Meeting (ringkasan diskusi, catatan perbaikan, tanggal, pencatat) | 11 |

### 5.2 Aturan status dan mesin alur

Status proposal/kegiatan memakai istilah brief: `Draft`, `Menunggu Persetujuan`, `Disetujui`, `Ditolak`, `Perlu Revisi`.

```
Draft -> Menunggu Persetujuan -> Disetujui -> Pemilihan PIC -> Rencana v1..vn -> Disetujui -> Diumumkan manual -> Pelaksanaan -> Laporan final -> Evaluasi
              |-> Perlu Revisi (diajukan ulang)          |-> Perlu Revisi (versi baru)
              |-> Ditolak                                |-> Ditolak
```

- `EVENT` menyimpan status proposal dan tahap berjalan (`PROPOSAL`, `PEMILIHAN_PIC`, `RENCANA`, `DIUMUMKAN`, `SELESAI`).
- `EVENT_PLAN` memiliki status sendiri per versi; versi baru dibuat setiap pengajuan ulang setelah `Perlu Revisi`, dengan nomor versi naik.
- `APPROVAL` mencatat setiap keputusan (setujui, tolak, revisi) beserta tahap (`PROPOSAL` atau `RENCANA`), catatan, dan pembuat keputusan. Catatan wajib untuk tolak dan revisi.
- `PIC_SELECTION` berstatus `DIBUKA` atau `SELESAI`; metode `VOTING`, `PENUNJUKAN_LANGSUNG`, atau `SUKARELA`.
- `ATTENDANCE` tidak menyimpan baris untuk anggota yang hadir. Hadir dihitung dari `EVENT_COMMITTEE` dikurangi baris tidak hadir. Alasan: `SAKIT`, `CUTI`, `DINAS_LUAR`, `KEPERLUAN_PRIBADI`, `LAINNYA` (catatan opsional).
- Pengumuman bersifat manual: backend hanya menyimpan teks pratinjau dan waktu PIC menandai "sudah diumumkan". Tidak ada panggilan API Telegram.

### 5.3 Daftar endpoint

**Auth**
- `POST /auth/login` -> token + profil (id, nama, peran, subteam)
- `GET /auth/me`

**Dashboard**
- `GET /dashboard` -> payload sesuai peran: kartu fokus, agenda terdekat, ringkasan angka (dari query nyata), aktivitas terbaru, antrean yang relevan

**Pengguna (Administrator)**
- `GET /users?q=&role=&page=` (tabel 12)
- `POST /users` (tambah pengguna)
- `PATCH /users/{id}` (nama, subteam, status aktif)
- `PATCH /users/{id}/role` (ubah peran; tolak bila menurunkan Administrator terakhir)
- `GET /roles`

**Proposal dan kegiatan**
- `GET /events?type=proposal&status=&mine=1&page=`
- `POST /events` (buat Draft: judul, deskripsi, estimasi tanggal, anggaran, lokasi)
- `GET /events/{id}` (detail + rencana aktif + panitia + status)
- `PATCH /events/{id}` (hanya pengaju, hanya saat Draft atau Perlu Revisi)
- `POST /events/{id}/submit` (validasi field wajib; membuat baris `APPROVAL` tahap Proposal; status menjadi Menunggu Persetujuan)
- `DELETE /events/{id}` (hanya Draft milik pengaju)

**Persetujuan (Product Manager)**
- `GET /approvals?status=menunggu&stage=&page=` (antrean + riwayat)
- `GET /approvals/{id}`
- `POST /approvals/{id}/decision` body `{ "keputusan": "SETUJUI" | "TOLAK" | "REVISI", "catatan": "..." }`
  - Sisi proposal: `SETUJUI` mengubah status menjadi Disetujui, mengisi `EVENT.pic_user_id` kosong sambil membuka tahap Pemilihan PIC, dan membuat `EVENT_COMMITTEE` untuk semua pengguna aktif satu divisi. `TOLAK` mengakhiri alur. `REVISI` mengembalikan ke pengaju.
  - Sisi rencana: `SETUJUI` mengunci versi rencana menjadi Disetujui dan membuka aksi pengumuman. `TOLAK` atau `REVISI` disertai catatan.
  - Menolak keputusan bila dokumen sudah diputuskan atau pemanggil bukan Product Manager.

**Pemilihan PIC**
- `GET /pic-selections?status=aktif` (daftar sesi untuk menu)
- `GET /events/{id}/pic-selection` (sesi, kandidat, jumlah suara bila diizinkan, suara pemanggil, sisa waktu)
- `POST /events/{id}/pic-selection` body `{ "metode": "VOTING" | "PENUNJUKAN_LANGSUNG" | "SUKARELA", "batas_waktu"?: "..." }` (Product Manager; hanya setelah proposal Disetujui dan belum ada PIC)
- `POST /events/{id}/pic-selection/candidates` body `{ "user_id", "pernyataan" }` (Sukarela: diri sendiri; Diusulkan: PM)
- `POST /events/{id}/pic-selection/candidates/{candidate_id}/vote` (satu suara per anggota; memilih ulang mengganti suara sebelumnya; ditolak setelah batas waktu atau sesi selesai)
- `DELETE /events/{id}/pic-selection/vote` (opsional bila anggota ingin mengosongkan suara sebelum ditutup)
- `POST /events/{id}/pic-selection/appoint` body `{ "user_id" }` (Penunjukan Langsung oleh PM; membuat `PIC_CANDIDATE` sumber penunjukan, menetapkan `EVENT.pic_user_id`, menutup sesi)
- `POST /events/{id}/pic-selection/close` (Voting/Sukarela: PM menetapkan hasil, mengisi `EVENT.pic_user_id`, menutup sesi; hasil voting adalah pilihan anggota yang ditetapkan PM, bukan skor)

**Rencana, kepanitiaan, pengumuman**
- `GET /events/{id}/plans` (semua versi + status)
- `POST /events/{id}/plans` (PIC membuat Draft versi baru: tanggal, waktu mulai/selesai, lokasi, anggaran, agenda)
- `PATCH /events/{id}/plans/{plan_id}` (hanya Draft milik PIC yang sama)
- `POST /events/{id}/plans/{plan_id}/submit` (mengajukan rencana; membuat `APPROVAL` tahap Rencana; status Menunggu Persetujuan)
- `GET /events/{id}/committees` (daftar panitia)
- `GET /events/{id}/announcement` (teks pratinjau yang dapat disalin PIC)
- `POST /events/{id}/announcement/acknowledge` (hanya PIC, hanya bila rencana aktif Disetujui; mencatat waktu pengumuman manual)

**Kehadiran**
- `GET /attendance` (daftar kegiatan untuk menu Kehadiran: milik PIC, atau semua untuk PM)
- `GET /events/{id}/attendance?status=&q=&page=` (daftar panitia + status turunan + rekap)
- `PUT /events/{id}/attendance/me` body `{ "alasan": "...", "catatan"?: "..." }` (membuat atau memperbarui ketidakhadiran sendiri; hanya panitia terdaftar; ditolak bila rekap sudah selesai atau kegiatan sudah lewat sesuai keputusan pada bagian 8)
- `DELETE /events/{id}/attendance/me` (mengembalikan ke default hadir)
- `PATCH /events/{id}/attendance/{user_id}` body `{ "status": "HADIR" | "TIDAK_HADIR", "alasan"?, "catatan"? }` (koreksi oleh PIC; `HADIR` menghapus baris penyimpangan)
- `POST /events/{id}/attendance/finalize` (PIC menandai rekap selesai; mengunci perubahan)
- `GET /events/{id}/attendance/export?format=csv` (unduhan rekap)

**Laporan dan evaluasi**
- `GET /reports?status=&page=` (daftar untuk menu Laporan & Evaluasi)
- `GET /events/{id}/report`
- `PUT /events/{id}/report` body `{ "ringkasan", "rekap_ketidakhadiran", "tautan_dokumentasi" }` (PIC; rekap ketidakhadiran dapat diisi otomatis dari data kehadiran lalu disunting)
- `POST /events/{id}/report/finalize` (menandai laporan final)
- `GET /events/{id}/evaluation`
- `PUT /events/{id}/evaluation` body `{ "ringkasan_diskusi", "catatan_perbaikan", "tanggal_monthly_meeting" }` (pencatat mengikuti jawaban pertanyaan terbuka)

## 6. Komponen UI dan state yang wajib ada

- Token `DESIGN.md` ditulis sebagai variabel CSS di `tokens.css` (warna, radius, ukuran huruf, spasi). Tidak ada nilai warna lepas di komponen.
- Semua input punya label terlihat, nama aksesibel, dan cincin fokus `forest` 2 px. Tombol ikon (tutup modal) memakai `aria-label`.
- Modal: fokus masuk ke judul, jebakan fokus, `Esc` menutup, fokus kembali ke pemicu.
- Status tidak hanya warna: badge selalu berisi teks.
- State wajib per halaman data: memuat (skeleton), kosong (pesan + aksi), galat (banner + "Coba lagi"), tanpa hak akses (pesan peran).
- Form: validasi di klien untuk field wajib, pesan galat dari server ditampilkan di dekat field atau banner.
- Tablet: navigasi horizontal, baris tabel 54 px, tombol aksi minimal 44 px.
- `prefers-reduced-motion`: transisi modal dan dropdown dimatikan.
- Teks tombol dan status persis seperti mockup (Bahasa Indonesia, sapaan "Anda", label peran mengikuti ERD).

## 7. Pertanyaan terbuka sebelum implementasi

1. Apakah penetapan PIC lewat Penunjukan Langsung dan penetapan hasil Voting dilakukan hanya oleh Product Manager, bukan Administrator?
2. Apakah 14 anggota Divisi IT (termasuk Product Manager dan Administrator) semuanya menjadi panitia dan tunduk pada default hadir?
3. Sampai kapan anggota boleh menyampaikan atau membatalkan ketidakhadiran: sebelum kegiatan mulai, atau sampai kegiatan selesai?
4. Siapa yang mengisi catatan Evaluasi Monthly Meeting: PIC kegiatan atau Product Manager?
5. Apakah Employee boleh melihat daftar hadir anggota lain, atau hanya status miliknya sendiri? Mockup 10 membatasi Employee pada status sendiri.
6. Format ekspor rekap kehadiran: CSV (usulan) atau Excel?
7. Lokasi backend dan versi pustaka yang disetujui (bagian 1).
8. Apakah tombol "Ekspor rekap" perlu langsung mengunduh CSV, atau hanya menampilkan pratinjau cetak?

## 8. Definisi selesai Tahap 2 (setelah desain disetujui)

- Semua rute pada bagian 3 ada dan dijaga matriks peran bagian 4.
- Aturan bisnis diuji di backend: satu suara per anggota (ubah suara bukan suara ganda), voting ditolak setelah ditutup, catatan wajib saat menolak atau revisi, kehadiran default hadir, kunci rekap, laporan final, panitia terbentuk otomatis, pengumuman hanya setelah rencana disetujui.
- Tidak ada data contoh yang tertanam di kode produksi; data awal hanya lewat seed pengembangan.
- Build frontend lolos, halaman dapat dipakai dengan keyboard, dan tidak ada teks yang meluber pada 1024 px dan 1440 px.
- Pemeriksaan klik dan state kosong/memuat/galat direkam sebelum serah terima.
