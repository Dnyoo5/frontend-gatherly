# Gatherly: Arah Desain dan Sistem Visual

Dokumen ini adalah keluaran Tahap 1 (desain) untuk Gatherly, ruang kerja internal Divisi IT, PT Kurasi Media Nusantara. Isinya: arah desain, token, katalog layar, dan alasan keputusan visual. Implementasi Vue.js + FastAPI + MySQL belum dikerjakan dan menunggu persetujuan desain.

- Sumber desain: `/home/riva/Gatherly/frontend/docs/design/Gatherly.figcraft` (3 halaman: Wireframe, High Fidelity, Tablet).
- Ekspor PNG: `docs/design/export/wireframe/`, `docs/design/export/mockup/`, `docs/design/export/tablet/`.
- Rencana Tahap 2: `docs/rencana-frontend.md`.

## 1. Catatan data dan aset

- Semua nama orang, email, tanggal, angka, tautan, dan nama kegiatan di mockup adalah **data contoh** untuk menguji keterbacaan dan kepadatan layar. Bukan data nyata dan bukan klaim statistik.
- Wordmark "Gatherly" adalah **placeholder tipografis** (Lato Black + titik terakota). Belum ada aset logo final; jangan dianggap logo resmi.
- Avatar memakai inisial di dalam lingkaran, bukan foto atau ilustrasi orang.
- Font Lato (SIL Open Font License) sudah terpasang di mesin pembuat mockup. Saat implementasi, berkas woff2 di-host lokal di aplikasi, bukan dari CDN.

## 2. Design Read (ditetapkan sebelum membuat layar)

- **Produk**: alat produktivitas internal untuk mengelola siklus kegiatan Divisi IT: ide, persetujuan, pemilihan PIC, rencana, pengumuman manual, kehadiran, laporan, evaluasi.
- **Pengguna**: 14 anggota Divisi IT dengan peran Employee, PIC, Product Manager, Administrator. Bukan konsumen publik, bukan pelanggan eksternal.
- **Pekerjaan utama yang harus terasa mudah**: melihat "apa yang perlu saya lakukan sekarang" (menyetujui, memilih, merevisi rencana, mengabsen, mencatat evaluasi), lalu menemukan bukti keputusan sebelumnya.
- **Sifat yang dituju**: rapi seperti buku agenda kerja, tenang, tegas, terpercaya. Bukan startup marketing, bukan dashboard analitik berat.
- **Dial**: **ENERGY 1 / RHYTHM 2 / MOTION 1**.
  - ENERGY 1: kepadatan informasi sedang, tanpa dekorasi berlebih, satu fokus per layar.
  - RHYTHM 2: ritme bervariasi antara kartu fokus gelap, kartu data putih, dan tabel; tidak semua bagian berbobot sama.
  - MOTION 1: nyaris tanpa animasi. Hanya buka/tutup modal dan dropdown (120-160 ms, opacity + geser 4 px), menghormati `prefers-reduced-motion`.
- **Batasan yang dijaga**: Bahasa Indonesia; desktop dan tablet; tanpa payment gateway, tiket publik, booking ruang otomatis, integrasi Telegram otomatis, chatbot AI, fitur sosial, atau skor rekomendasi SPK. Voting hanya untuk memilih PIC.

## 3. Arah visual: "Agenda Planner"

Gatherly terasa seperti buku agenda rapat yang dirapikan: latar kertas hangat, kartu putih bergaris tipis, judul tebal, dan penanda tanggal yang mudah dipindai.

Empat ciri identitas yang diulang konsisten:

1. **Wordmark tipografis**: "Gatherly" Lato Black dengan titik akhir terakota. Muncul di sidebar, login, dan header tablet.
2. **Blok tanggal**: angka hari besar + bulan kecil (14 Jan, 22 Jan, 18 Des). Dipakai untuk menandai kegiatan di agenda, pemilihan PIC, kehadiran, dan laporan.
3. **Garis waktu langkah**: node bulat terhubung garis. Selesai = lingkaran hijau dengan centang, langkah aktif = lingkaran terakota bernomor, belum = lingkaran garis. Versi horizontal di halaman Kegiatan, versi vertikal di kartu agenda Login.
4. **Kartu fokus gelap**: satu blok hijau tinta di Dashboard untuk satu tindakan terpenting saat itu (voting atau antrean persetujuan). Hanya di sini tombol terakota solid muncul.

## 4. Warna

Tiga warna inti (hijau tinta, hijau hutan, kertas) + satu aksen (terakota). Semua pasangan teks utama memenuhi WCAG AA (4.5:1 untuk teks normal, 3:1 untuk teks besar).

| Token | Hex | Pemakaian |
| --- | --- | --- |
| `ink` | `#12312C` | Sidebar, judul, kartu fokus, latar panel Login kiri |
| `forest` | `#0E5A4A` | Tombol utama, tab aktif, tautan, teks status info |
| `paper` | `#F6F3EC` | Latar area konten |
| `surface` | `#FFFFFF` | Kartu, topbar, modal, input |
| `accent` | `#C24A24` | Satu aksen: langkah aktif, tombol voting, titik wordmark di latar terang |
| `accentBright` | `#E07A52` | Aksen di atas latar gelap (node aktif, titik wordmark sidebar, progress) |
| `accentSoft` / `accentDark` | `#FBE8DF` / `#9E3A1B` | Latar dan teks badge aksen |
| `text` | `#1E2B28` | Teks isi |
| `muted` | `#5A6863` | Teks sekunder, placeholder, metadata |
| `line` | `#DDD6C8` | Garis pemisah dan tepi kartu (dekoratif) |
| `lineStrong` | `#C4BCAC` | Garis dekoratif yang lebih tegas |
| `control` | `#867E6E` | Tepi kontrol interaktif: input, select, tombol sekunder/ghost (4.02:1 di atas putih) |
| `surfaceAlt` | `#EFEAE0` | Latar kotak netral di dalam kartu |
| `sidebarActive` | `#1D463D` | Item sidebar aktif |
| `sidebarText` / `sidebarMuted` | `#C9DAD4` / `#9BB5AD` | Teks nav / teks sekunder di sidebar |
| `sidebarLine` | `#2A4A43` | Garis pemisah sidebar |

Status memakai latar lembut, tepi tipis, dan teks gelap. Status tidak pernah disampaikan lewat warna saja; selalu ada label teks.

| Status | Latar | Teks | Tepi |
| --- | --- | --- | --- |
| Draft / netral | `#ECE8DF` | `#46524E` | `#D5CEC0` |
| Menunggu Persetujuan | `#FBF0D4` | `#6B4C00` | `#E3BD6B` |
| Disetujui | `#E3F0E7` | `#1B5A37` | `#A7CDB4` |
| Ditolak | `#FAE5E2` | `#8A2A22` | `#E4A69E` |
| Perlu Revisi | `#FCEADF` | `#8A3A16` | `#EDB89B` |
| Info tahap (Proposal, Rencana akhir, Voting berlangsung) | `#E8F1ED` | `#0E5A4A` | `#A8CBBF` |
| Aksen (badge Administrator, penanda) | `#FBE8DF` | `#9E3A1B` | `#EBC0AE` |

Kontras terukur (dihitung dari nilai hex, rasio WCAG):

| Pasangan | Rasio |
| --- | --- |
| Teks `#1E2B28` di atas kertas `#F6F3EC` | 12.62 |
| Teks sekunder `#5A6863` di atas kertas / putih | 5.27 / 5.84 |
| Teks sidebar `#C9DAD4` di atas `#12312C` | 9.63 |
| Teks sekunder sidebar `#9BB5AD` di atas `#12312C` | 6.40 |
| Putih di atas `forest` \(tombol utama\) | 8.14 |
| Putih di atas `accent` \(tombol "Lihat voting"\) | 4.89 |
| `forest` di atas `#E8F1ED` | 7.07 |
| Badge: netral / menunggu / disetujui / ditolak / revisi / info / aksen | 6.66 / 6.96 / 6.97 / 7.13 / 6.66 / 7.07 / 5.76 |
| Tepi kontrol `#867E6E` di atas putih / kertas | 4.02 / 3.63 |
| `accentBright` di atas `ink` | 4.71 |

## 5. Tipografi

Lato: humanis, netral, tegas di bobot berat, tetap ramah untuk tim internal. Bobot yang dipakai: 400, 500, 700, 900.

| Peran | Ukuran / bobot | Catatan |
| --- | --- | --- |
| Judul halaman | 28 px / 900 | Satu per layar, di kiri atas |
| Angka statistik | 28-36 px / 900 | Tanpa label berlebihan |
| Judul seksi / kartu | 15-18 px / 700 | Kalimat biasa, bukan huruf kapital semua |
| Isi | 13.5-14 px / 400-500, tinggi baris 150-160% | Nyaman untuk paragraf penjelasan |
| Meta / label | 11-13 px / 500-700 | Tanggal, email, label input, nama tabel |
| Tombol | 12.5-15 px / 700 | Tanpa huruf kapital paksa, tanpa spasi huruf lebar |
| Angka tanggal | 24-27 px / 900 | Di dalam blok tanggal |

Tidak ada huruf kapital semua dengan tracking lebar, tidak ada font monospace, tidak ada ikon dekoratif. Ikon hanya garis fungsional sederhana (centang, plus, panah, salin, tautan, info, kunci, kalender, jam, pengguna, cari, tutup) dengan makna langsung.

## 6. Tata letak, bentuk, elevasi

- **Desktop 1440 x 900**: sidebar tetap 248 px, topbar 64 px, padding konten 32 px, lebar konten 1128 px. Grid kartu memakai kelipatan 4 px; jarak antarkartu 16-24 px.
- **Tablet 1024 x 768**: sidebar diganti topbar dua baris (116 px: merek + pengguna di baris atas, navigasi horizontal di baris bawah). Padding konten 28 px. Baris tabel 54 px dan tombol aksi 44 px untuk jangkauan sentuh.
- **Rencana responsif**: 1280-1439 px merapatkan padding; di bawah 1024 px sidebar menjadi drawer; di bawah 768 px kartu ditumpuk satu kolom. Tampilan ponsel belum dimockup karena brief meminta desktop dan tablet.
- **Radius**: kartu 14-16 px, panel dalam 10-12 px, tombol dan input 10 px, badge 6 px, blok tanggal 10-12 px, avatar lingkaran. Tidak semua elemen dibuat pill.
- **Elevasi**: kartu hanya memakai tepi 1 px, tanpa bayangan. Bayangan hanya untuk modal (0 16 40, `#0B1F1B40`) dengan scrim `#0B1E1A` 58%, dan dropdown (0 4 12, `#12312C26`) bila diperlukan di implementasi.
- **Tanpa** gradien, glassmorphism, glow, pola grid, atau ilustrasi stok.

## 7. Komponen bersama dan state

- **Sidebar**: item berbeda per peran; badge angka untuk antrean (Persetujuan milik PM, Pemilihan PIC milik Employee); penanda aktif garis terakota di kiri; footer tagline "Plan Together, Celebrate Together."
- **Topbar**: breadcrumb di kiri, nama + peran + avatar inisial + tombol "Keluar" di kanan.
- **Header halaman**: judul, subjudul konteks, aksi utama di kanan (satu tombol utama).
- **Tab**: garis bawah hijau untuk tab aktif; dipakai di Proposal, Persetujuan, Kegiatan, Kehadiran, Kelola Pengguna.
- **Tabel**: header 12 px, baris 50-54 px, garis pemisah tipis, aksi baris berupa tombol ghost.
- **Modal**: radius 18 px, bayangan, tombol tutup 32 px, fokus di judul, aksi di kanan bawah. Dua contoh: "Tetapkan PIC" dan "Sampaikan ketidakhadiran".
- **Kotak informasi**: latar `forestSoft` dengan ikon info untuk aturan bisnis ("Semua anggota dianggap hadir secara default", "Peran PIC tidak ditetapkan di halaman ini").
- **Kotak terkunci**: latar kertas dengan ikon kunci untuk aksi yang belum boleh dilakukan (pengumuman sebelum rencana akhir disetujui).
- **State di implementasi** (belum digambar sebagai layar terpisah): kosong (misalnya "Belum ada proposal" dengan aksi utama), memuat (skeleton kartu/tabel), galat (banner "Gagal memuat data. Coba lagi."),nonaktif (tombol abu-abu dengan teks tetap terbaca), fokus keyboard (cincin `forest` 2 px, offset 2 px).

## 8. Katalog layar

### 8.1 Wireframe low-fi (8 layar, 720 x 450)

Kerangka abu-abu tanpa warna dan tanpa data untuk menyepakati struktur sebelum detail visual.

| Kode | Layar | Berkas |
| --- | --- | --- |
| WF-01 | Login | [wf-01-login.png](docs/design/export/wireframe/wf-01-login.png) |
| WF-02 | Dashboard | [wf-02-dashboard.png](docs/design/export/wireframe/wf-02-dashboard.png) |
| WF-03 | Proposal | [wf-03-proposal.png](docs/design/export/wireframe/wf-03-proposal.png) |
| WF-04 | Persetujuan | [wf-04-persetujuan.png](docs/design/export/wireframe/wf-04-persetujuan.png) |
| WF-05 | Pemilihan PIC | [wf-05-pemilihan-pic.png](docs/design/export/wireframe/wf-05-pemilihan-pic.png) |
| WF-06 | Kegiatan | [wf-06-kegiatan.png](docs/design/export/wireframe/wf-06-kegiatan.png) |
| WF-07 | Kehadiran | [wf-07-kehadiran.png](docs/design/export/wireframe/wf-07-kehadiran.png) |
| WF-08 | Laporan & Evaluasi | [wf-08-laporan-evaluasi.png](docs/design/export/wireframe/wf-08-laporan-evaluasi.png) |

### 8.2 Mockup high fidelity (12 layar, 1440 x 900)

| Kode | Layar | Peran | Rute usulan | Fokus visual | Berkas |
| --- | --- | --- | --- | --- | --- |
| 01 | Login | Semua | `/login` | Kartu agenda + form masuk | [01-login.png](docs/design/export/mockup/01-login.png) |
| 02 | Dashboard | Employee | `/beranda` | Kartu fokus voting PIC | [02-dashboard-employee.png](docs/design/export/mockup/02-dashboard-employee.png) |
| 03 | Dashboard | Product Manager | `/beranda` | Antrean persetujuan | [03-dashboard-pm.png](docs/design/export/mockup/03-dashboard-pm.png) |
| 04 | Proposal Kegiatan | Employee | `/proposal` | Detail proposal terpilih + riwayat | [04-proposal-employee.png](docs/design/export/mockup/04-proposal-employee.png) |
| 05 | Persetujuan | Product Manager | `/persetujuan` | Dokumen keputusan + catatan | [05-persetujuan-pm.png](docs/design/export/mockup/05-persetujuan-pm.png) |
| 06 | Pemilihan PIC (Voting) | Employee | `/pemilihan-pic` | Kandidat + status suara | [06-pemilihan-pic-voting.png](docs/design/export/mockup/06-pemilihan-pic-voting.png) |
| 07 | Pemilihan PIC (Penunjukan Langsung) | Product Manager | `/pemilihan-pic/:eventId` | Modal "Tetapkan PIC" | [07-pemilihan-pic-penunjukan-langsung.png](docs/design/export/mockup/07-pemilihan-pic-penunjukan-langsung.png) |
| 08 | Kegiatan (Rencana, Pengumuman, Kepanitiaan) | PIC | `/kegiatan/:id` | Rencana v2 berstatus Perlu Revisi | [08-kegiatan-pic.png](docs/design/export/mockup/08-kegiatan-pic.png) |
| 09 | Kehadiran (Rekap PIC) | PIC | `/kehadiran/:eventId` | Statistik hadir vs tidak hadir + tabel | [09-kehadiran-pic.png](docs/design/export/mockup/09-kehadiran-pic.png) |
| 10 | Kehadiran (Form Employee) | Employee | `/kehadiran/:eventId` | Modal "Sampaikan ketidakhadiran" | [10-kehadiran-employee.png](docs/design/export/mockup/10-kehadiran-employee.png) |
| 11 | Laporan & Evaluasi | PIC | `/laporan/:eventId` | Laporan final + evaluasi Monthly Meeting | [11-laporan-evaluasi-pic.png](docs/design/export/mockup/11-laporan-evaluasi-pic.png) |
| 12 | Kelola Pengguna | Administrator | `/pengguna` | Tabel akun dan peran | [12-kelola-pengguna-administrator.png](docs/design/export/mockup/12-kelola-pengguna-administrator.png) |

Catatan cakupan peran:

- Tiga metode pemilihan PIC diwakili oleh layar 06 dan 07: Voting (06), calon Sukarela/Diusulkan (badge sumber di 06), dan Penunjukan Langsung (07). Metode Sukarela memakai halaman Pemilihan PIC yang sama dengan status pendaftaran calon.
- Dashboard PIC dan Dashboard Administrator tidak dibuat terpisah; keduanya memakai kerangka Dashboard yang sama dengan kartu tugas sesuai peran (misalnya kegiatan yang dipimpin untuk PIC, ringkasan akun untuk Administrator).
- Layar 12 adalah varian peran Administrator, di luar delapan layar inti alur kegiatan.

### 8.3 Tablet (2 layar, 1024 x 768)

| Kode | Layar | Peran | Berkas |
| --- | --- | --- | --- |
| T-01 | Dashboard | Employee | [t-01-dashboard-tablet.png](docs/design/export/tablet/t-01-dashboard-tablet.png) |
| T-02 | Kehadiran | PIC | [t-02-kehadiran-tablet.png](docs/design/export/tablet/t-02-kehadiran-tablet.png) |

## 9. Pemetaan alur bisnis ke layar

| Langkah bisnis | Layar yang menunjukkan |
| --- | --- |
| Employee mengajukan ide | 02 (tombol "Ajukan Ide"), 04 (daftar + detail proposal, status Draft sampai Ditolak) |
| PM meninjau proposal | 03 (antrean), 05 (setujui, tolak, atau revisi dengan catatan wajib) |
| PIC dipilih (Voting / Penunjukan Langsung / Sukarela) | 06 (voting, satu suara per anggota, dapat diubah sebelum ditutup), 07 (penunjukan langsung oleh PM), badge sumber kandidat Sukarela/Diusulkan |
| Semua anggota IT menjadi panitia | 08 (kartu Kepanitiaan: 14 anggota, "Seluruh anggota Divisi IT otomatis menjadi panitia") |
| PIC menyusun rencana dan mengajukan | 08 (form rencana, versi, catatan PM, tombol "Ajukan Ulang Rencana"), 05 (PM meninjau rencana akhir) |
| Rencana disetujui, PIC mengumumkan manual via Telegram | 08 (kotak pratinjau teks, tombol nonaktif sebelum disetujui, panduan "PIC mengirim pengumuman manual melalui grup Telegram IT, lalu menandainya di sini"), kartu Login/agenda berstatus "Sudah diumumkan" |
| Semua anggota default hadir | 09 (statistik "Dianggap hadir", alasan "Otomatis (default)"), 10 ("Anda dianggap hadir") |
| Anggota menyampaikan ketidakhadiran | 10 (alasan: Sakit, Cuti, Dinas luar, Keperluan pribadi, Lainnya; keterangan opsional) |
| PIC merekap ketidakhadiran | 09 (tabel + ubah, ekspor rekap, tandai rekap selesai) |
| Laporan dan evaluasi Monthly Meeting | 11 (ringkasan, rekap ketidakhadiran, tautan dokumentasi, catatan diskusi dan perbaikan) |
| Administrator mengelola akun | 12 (daftar pengguna, peran, ubah peran, tambah pengguna) |

## 10. Purpose-Gate (alasan setiap teknik)

- **Sidebar gelap vs kanvas kertas**: pemisah permanen antara navigasi dan pekerjaan; bukan gradien atau glass.
- **Terakota hanya di titik keputusan**: tombol voting, node langkah aktif, progress, serta titik wordmark. Tombol utama lain hijau agar aksen tetap bermakna.
- **Kartu fokus gelap**: memberi satu titik masuk "apa yang harus saya lakukan" di Dashboard, lalu menurun ke kartu putih dan tabel.
- **Tanpa bayangan di kartu**: informasi dipisahkan oleh tepi hangat dan latar kertas; bayangan disimpan untuk lapisan yang benar-benar mengambang (modal).
- **Tipografi Lato**: tegas di bobot 900 untuk judul dan angka, tetap ramah di teks isi; mendukung identitas "agenda kerja" tanpa font dekoratif.
- **Badge kotak 6 px, bukan pill**: status adalah label data, bukan tombol atau merek.
- **Avatar inisial**: tidak memalsukan foto orang; cukup untuk membedakan anggota di tabel dan daftar kandidat.
- **Ikon garis fungsional**: hanya untuk aksi atau penanda yang jelas; tanpa ikon hias, sparkle, atau ilustrasi stok.

## 11. Yang sengaja tidak dikerjakan pada tahap ini

- Implementasi Vue.js, FastAPI, dan MySQL: menunggu persetujuan desain. Lihat `docs/rencana-frontend.md`.
- Aset logo resmi: wordmark tipografis adalah placeholder.
- Mockup khusus ponsel, dark mode, dan halaman daftar indeks terpisah untuk setiap menu: belum diminta; pola tabel/kartu yang sama dipakai saat implementasi.
- Aset Figma atau pustaka komponen kode: sumber desain adalah berkas `.figcraft` dan token di dokumen ini.
- Semua fitur terlarang di brief: tidak ada payment, tiket publik, booking ruang, integrasi Telegram otomatis, chatbot, fitur sosial, atau skor SPK.
